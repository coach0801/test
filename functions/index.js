const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { defineSecret } = require("firebase-functions/params");

initializeApp();

const pagaloIdenEmpresa = defineSecret("PAGALO_IDEN_EMPRESA");
const pagaloToken = defineSecret("PAGALO_TOKEN");
const pagaloKeyPublic = defineSecret("PAGALO_KEY_PUBLIC");
const pagaloKeySecret = defineSecret("PAGALO_KEY_SECRET");

const SERVICE_FEE_GTQ = 2.0;
const PAGALO_API_URL = "https://app.pagalo.co/api/v1/integracionpg";

exports.pagaloPayment = onRequest(
  {
    region: "us-central1",
    cors: true,
    secrets: [pagaloIdenEmpresa, pagaloToken, pagaloKeyPublic, pagaloKeySecret],
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    try {
      const { orderId, vendorId, branchId, amount, items, card, customer } =
        req.body;

      if (!orderId || !amount || amount < 1 || !card || !card.accountNumber) {
        res
          .status(400)
          .json({ error: "Datos incompletos para procesar el pago." });
        return;
      }

      const idenEmpresa = pagaloIdenEmpresa.value();
      const token = pagaloToken.value();
      const keyPublic = pagaloKeyPublic.value();
      const keySecret = pagaloKeySecret.value();

      if (!idenEmpresa || !token || !keyPublic || !keySecret) {
        console.error("Pagalo credentials not configured");
        res.status(500).json({ error: "Pasarela de pago no configurada." });
        return;
      }

      // Build Pagalo request
      const pagaloBody = {
        empresa: {
          idenEmpresa,
          key_public: keyPublic,
          key_secret: keySecret,
        },
        cliente: {
          firstName: customer?.firstName || "Cliente",
          lastName: customer?.lastName || "",
          street1: "",
          city: "Guatemala",
          state: "Guatemala",
          country: "GT",
          postalCode: "01001",
          email: customer?.email || "cliente@svh.gt",
          ipAddress: req.ip || "0.0.0.0",
          Total: amount,
          fecha_transaccion: new Date().toISOString().split("T")[0],
          identifier: "CF",
        },
        tarjetaPagalo: {
          nameCard: card.nameCard,
          accountNumber: card.accountNumber.replace(/\s/g, ""),
          expirationMonth: card.expirationMonth.padStart(2, "0"),
          expirationYear: card.expirationYear,
          CVVCard: card.cvv,
        },
        detalle: (items || []).map((item, idx) => ({
          id_producto: item.id_producto || String(idx + 1),
          cantidad: item.cantidad,
          tipo: "product",
          nombre: item.nombre,
          precio: item.precio,
        })),
      };

      // Call Pagalo API
      const pagaloResponse = await fetch(`${PAGALO_API_URL}/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pagaloBody),
      });

      const pagaloData = await pagaloResponse.json();

      const db = getFirestore();
      const orderRef = db.collection("orders").doc(orderId);

      const isSuccess =
        pagaloData.decision === "ACCEPT" ||
        pagaloData.status === "ACCEPT" ||
        pagaloData.estado === "ACEPTADA" ||
        (pagaloResponse.ok && pagaloData.decision !== "DECLINE");

      if (isSuccess && pagaloData.decision !== "DECLINE") {
        const pagaloTxnId =
          pagaloData.transaccion ||
          pagaloData.id ||
          pagaloData.referencia ||
          orderId;

        // Update order to paid
        await orderRef.update({
          status: "paid",
          pagaloTransactionId: pagaloTxnId,
          paymentStatus: "succeeded",
          paidAt: Date.now(),
          updatedAt: Date.now(),
        });

        // Calculate vendor amount
        const vendorAmount = amount - SERVICE_FEE_GTQ;

        // Create transaction record
        const transactionRef = db.collection("transactions").doc();
        await transactionRef.set({
          id: transactionRef.id,
          orderId,
          vendorId: vendorId || "",
          branchId: branchId || "",
          amount,
          serviceFee: SERVICE_FEE_GTQ,
          vendorAmount: Math.max(0, vendorAmount),
          pagaloTransactionId: pagaloTxnId,
          currency: "gtq",
          status: "succeeded",
          createdAt: Date.now(),
        });

        // Update wallet balance
        if (vendorId) {
          const walletRef = db.collection("wallets").doc(vendorId);
          const walletDoc = await walletRef.get();
          if (walletDoc.exists) {
            await walletRef.update({
              balance: FieldValue.increment(Math.max(0, vendorAmount)),
              totalEarned: FieldValue.increment(Math.max(0, vendorAmount)),
              updatedAt: Date.now(),
            });
          }
        }

        res.json({
          success: true,
          transactionId: pagaloTxnId,
          message: "Pago procesado exitosamente.",
        });
      } else {
        const errorMessage =
          pagaloData.descripcion ||
          pagaloData.message ||
          pagaloData.error ||
          "El pago fue rechazado.";

        await orderRef.update({
          paymentStatus: "failed",
          updatedAt: Date.now(),
        });

        res.status(402).json({ success: false, error: errorMessage });
      }
    } catch (error) {
      console.error("Error processing Pagalo payment:", error);
      res.status(500).json({ error: "Error interno del servidor." });
    }
  }
);
