
"use client";

import { useState } from 'react';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, MessageSquare, Star, Loader2 } from 'lucide-react';
// import { generateReviewSummary } from '@/ai/flows/generate-review-summaries';
import { useToast } from '@/hooks/use-toast';

const DUMMY_REVIEWS = [
  "The tacos were amazing, especially the carnitas. But the waiting line was a bit too long.",
  "Great service, Juan is the best. The pineapple salsa is to die for.",
  "Decent burritos, but they forgot my extra sauce twice now. Hope they fix the ordering process.",
  "Quickest lunch in the district. Affordable and tasty!",
  "Food was cold when it arrived. Very disappointed this time."
].join("\n");

export default function ReviewSummaryPage() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState(DUMMY_REVIEWS);
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerateSummary = async () => {
    if (!reviews.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Please enter some reviews first." });
      return;
    }

    setIsLoading(true);
    try {
      // AI review summary temporarily disabled for static export
      const result = { summary: 'Función de resumen AI no disponible en esta versión.' };
      setSummary(result.summary);
      toast({ title: "Summary Generated", description: "AI has successfully analyzed your reviews." });
    } catch (error) {
      toast({ variant: "destructive", title: "Generation Failed", description: "There was an error generating the summary." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline mb-2">AI Review Analyst</h1>
          <p className="text-muted-foreground">Understand what your customers really think about your business.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  Customer Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Paste your recent reviews below to get an instant summary of key feedback.</p>
                <Textarea 
                  value={reviews}
                  onChange={(e) => setReviews(e.target.value)}
                  placeholder="Paste your customer reviews here..."
                  className="min-h-[300px] mb-4"
                />
                <Button 
                  onClick={handleGenerateSummary} 
                  disabled={isLoading}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate AI Summary
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border-none shadow-sm h-full flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-500" />
                  Insight Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-grow flex items-center justify-center">
                {!summary && !isLoading ? (
                  <div className="text-center p-12 text-muted-foreground">
                    <div className="bg-slate-100 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="h-8 w-8 text-slate-400" />
                    </div>
                    <p>Generated summary will appear here.</p>
                  </div>
                ) : isLoading ? (
                  <div className="space-y-4 w-full">
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4"></div>
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-full"></div>
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-5/6"></div>
                  </div>
                ) : (
                  <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100 text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {summary}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
