// 'use server'; // Disabled for static export

/**
 * @fileOverview This file contains a Genkit flow for generating summaries of customer reviews.
 *
 * The flow takes customer reviews as input and returns a concise summary highlighting key feedback.
 *
 * @exported
 * - `generateReviewSummary` - The main function to generate review summaries.
 * - `GenerateReviewSummaryInput` - The input type for the generateReviewSummary function.
 * - `GenerateReviewSummaryOutput` - The output type for the generateReviewSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

/**
 * Input schema for the review summary generation.
 */
const GenerateReviewSummaryInputSchema = z.object({
  reviews: z
    .string()
    .describe('A string containing customer reviews to be summarized.'),
});
export type GenerateReviewSummaryInput = z.infer<typeof GenerateReviewSummaryInputSchema>;

/**
 * Output schema for the review summary generation.
 */
const GenerateReviewSummaryOutputSchema = z.object({
  summary: z
    .string()
    .describe('A concise summary of the customer reviews, highlighting key feedback.'),
});
export type GenerateReviewSummaryOutput = z.infer<typeof GenerateReviewSummaryOutputSchema>;

/**
 * Main function to generate a summary of customer reviews.
 * @param input - The input containing the customer reviews.
 * @returns A promise that resolves to the generated review summary.
 */
export async function generateReviewSummary(input: GenerateReviewSummaryInput): Promise<GenerateReviewSummaryOutput> {
  return generateReviewSummaryFlow(input);
}

/**
 * Prompt definition for generating the review summary.
 */
const generateReviewSummaryPrompt = ai.definePrompt({
  name: 'generateReviewSummaryPrompt',
  input: {schema: GenerateReviewSummaryInputSchema},
  output: {schema: GenerateReviewSummaryOutputSchema},
  prompt: `You are an AI assistant helping vendors understand customer feedback.
  Please provide a concise summary of the following customer reviews, highlighting key points and overall sentiment.
  Reviews: {{{reviews}}}
  Summary: `,
});

/**
 * Genkit flow for generating the review summary.
 */
const generateReviewSummaryFlow = ai.defineFlow(
  {
    name: 'generateReviewSummaryFlow',
    inputSchema: GenerateReviewSummaryInputSchema,
    outputSchema: GenerateReviewSummaryOutputSchema,
  },
  async input => {
    const {output} = await generateReviewSummaryPrompt(input);
    return output!;
  }
);
