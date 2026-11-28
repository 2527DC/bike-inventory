"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ChevronDown, ChevronUp, MessageSquare, Landmark, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiTry } from "@/lib/api-client";
import { formatCurrency } from "./types";

interface MinedCategoryInsight {
  category: string;
  label: string;
  observedCount: number;
  observedAmount: number;
  sharePercent: number;
  chatKeywords: string[];
  bankNarrationPatterns: string[];
}

interface SpenderChatProfile {
  spenderName: string;
  roleLabel: string;
  storeName: string;
  primaryCategories: string[];
  monthlySpendEstimate: number;
  chatSampleQuote: string;
  topRecurringItems: string[];
}

interface MiningPayload {
  summary: {
    analyzedExpenseRecords: number;
    analyzedBankDebitLines: number;
    analyzedSpenderChats: number;
    topTwoCategoriesSharePercent: number;
  };
  spenderProfiles: SpenderChatProfile[];
  minedCategories: MinedCategoryInsight[];
}

export function MinedCategoryInsightsCard({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const [data, setData] = useState<MiningPayload | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiTry<MiningPayload>("/api/expenses/mining").then(({ data: res }) => {
      if (!cancelled && res) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data) return null;

  return (
    <Card className="mb-3 border-amber-200 bg-amber-50/40">
      <CardContent className="p-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-xs font-bold text-slate-900">
                  Bank Data + Two Floor Spenders&apos; Chat Category Mining
                </h2>
                <Badge className="bg-amber-100 text-amber-900 text-[10px] whitespace-nowrap">INV-004</Badge>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Derived from {data.summary.analyzedBankDebitLines} bank debit lines &amp; {data.summary.analyzedSpenderChats} floor spender WhatsApp chats (Iqbal Bhai &amp; Counter Lead). Top 2 categories account for{" "}
                <strong>{data.summary.topTwoCategoriesSharePercent}%</strong> of floor spend.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link href="/expenses/new">
              <Button size="sm" variant="outline" className="text-xs h-8 bg-white">
                <Zap className="h-3.5 w-3.5 mr-1 text-amber-600" />
                1-Tap Floor Entry
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setExpanded((v) => !v)}
              className="text-xs h-8 bg-white"
            >
              {expanded ? (
                <>
                  Hide Insights <ChevronUp className="h-3.5 w-3.5 ml-1" />
                </>
              ) : (
                <>
                  View Mined Data <ChevronDown className="h-3.5 w-3.5 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Always-visible quick category chips */}
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {data.minedCategories.slice(0, 6).map((c) => (
            <button
              key={c.category}
              type="button"
              onClick={() => onSelectCategory?.(c.category)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-amber-400 text-[11px] text-slate-800 transition-colors"
            >
              <span className="font-semibold">{c.label}</span>
              <span className="text-slate-500">({c.sharePercent}%)</span>
            </button>
          ))}
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-amber-200/70 space-y-3">
            {/* Two Floor Spenders' WhatsApp Chat Profiles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {data.spenderProfiles.map((sp) => (
                <div
                  key={sp.spenderName}
                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                      <span className="text-xs font-bold text-slate-900">{sp.spenderName}</span>
                    </div>
                    <Badge className="bg-slate-100 text-slate-700 text-[10px]">
                      ~{formatCurrency(sp.monthlySpendEstimate)}/mo
                    </Badge>
                  </div>
                  <p className="text-[11px] italic text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                    {sp.chatSampleQuote}
                  </p>
                  <ul className="text-[11px] text-slate-600 list-disc list-inside space-y-0.5">
                    {sp.topRecurringItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Category Table */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10px] font-semibold text-slate-600">
                    <th className="py-1.5 px-2.5">Mined Category</th>
                    <th className="py-1.5 px-2.5 text-right">Frequency</th>
                    <th className="py-1.5 px-2.5 text-right">Total Spend</th>
                    <th className="py-1.5 px-2.5">WhatsApp Chat Keywords</th>
                    <th className="py-1.5 px-2.5">Bank Narration Signatures</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.minedCategories.map((cat) => (
                    <tr key={cat.category}>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                        {cat.label}{" "}
                        <span className="text-[10px] text-amber-700 font-bold">
                          ({cat.sharePercent}%)
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-slate-600">
                        {cat.observedCount} txns
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-semibold text-slate-900">
                        {formatCurrency(cat.observedAmount)}
                      </td>
                      <td className="py-1.5 px-2.5 text-[11px] text-slate-600">
                        {cat.chatKeywords.join(", ")}
                      </td>
                      <td className="py-1.5 px-2.5 text-[11px] font-mono text-slate-500">
                        <Landmark className="h-3 w-3 inline mr-1 text-slate-400" />
                        {cat.bankNarrationPatterns.join(" · ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
