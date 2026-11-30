import React, { useMemo, useState } from 'react';
import {
  AUDIO_IN_SECONDS_PER_TX,
  AUDIO_OUT_SECONDS_PER_TX,
  calculateRoiMetrics,
  MANUAL_ERROR_RATE,
  VOICE_ERROR_RATE,
} from '../../engine/rules';
import { Counter } from '../ui/Counter';
import { SpotlightCard } from '../ui/SpotlightCard';
import { WordReveal } from '../ui/WordReveal';

export function RoiCalculator() {
  const [entriesPerDay, setEntriesPerDay] = useState(80);
  const [manualSeconds, setManualSeconds] = useState(45);
  const [voiceSeconds, setVoiceSeconds] = useState(8);
  const [hourlyValue, setHourlyValue] = useState(150);
  const [ratePerMinRaw, setRatePerMinRaw] = useState('');

  const parsedRate = useMemo(() => {
    const trimmed = ratePerMinRaw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [ratePerMinRaw]);

  const roi = useMemo(
    () =>
      calculateRoiMetrics({
        entriesPerDay,
        manualSecondsPerEntry: manualSeconds,
        voiceSecondsPerEntry: voiceSeconds,
        hourlyValueInr: hourlyValue,
        ratePerMinInr: parsedRate,
      }),
    [entriesPerDay, manualSeconds, voiceSeconds, hourlyValue, parsedRate]
  );

  return (
    <section id="roi" className="section-lazy relative py-24 sm:py-32 border-t border-white/6">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#FF9F1C] uppercase">
            Measurable ROI
          </p>
          <WordReveal
            as="h2"
            text="Numbers a shopkeeper"
            highlightTail="believes."
            className="mt-3 font-display text-[clamp(2rem,4vw,3.15rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
          />
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: 4 Interactive Sliders */}
          <SpotlightCard className="p-6 sm:p-8 lg:col-span-6">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">
              Adjust your shop profile
            </h3>
            <p className="mt-1 text-xs text-[#A8B3C7]">
              Move any slider to recalculate monthly time saved, value recovered, and scale impact.
            </p>

            <div className="mt-7 space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-entries" className="text-[#D6DEEE]">
                    Entries per day
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#FF9F1C]">
                    {entriesPerDay} / day
                  </span>
                </div>
                <input
                  id="roi-entries"
                  type="range"
                  min={20}
                  max={300}
                  step={5}
                  value={entriesPerDay}
                  onChange={(e) => setEntriesPerDay(Number(e.target.value))}
                  className="vk-slider w-full"
                />
                <div className="mt-1 flex justify-between font-mono-tabular text-[11px] text-[#6B778C]">
                  <span>20</span>
                  <span>300</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-manual" className="text-[#D6DEEE]">
                    Seconds per manual entry
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#FF9F1C]">
                    {manualSeconds} s
                  </span>
                </div>
                <input
                  id="roi-manual"
                  type="range"
                  min={20}
                  max={120}
                  step={1}
                  value={manualSeconds}
                  onChange={(e) => setManualSeconds(Number(e.target.value))}
                  className="vk-slider w-full"
                />
                <div className="mt-1 flex justify-between font-mono-tabular text-[11px] text-[#6B778C]">
                  <span>20 s</span>
                  <span>120 s</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-voice" className="text-[#D6DEEE]">
                    Voice seconds per entry
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#2DE2C5]">
                    {voiceSeconds} s
                  </span>
                </div>
                <input
                  id="roi-voice"
                  type="range"
                  min={3}
                  max={15}
                  step={1}
                  value={voiceSeconds}
                  onChange={(e) => setVoiceSeconds(Number(e.target.value))}
                  className="vk-slider w-full"
                />
                <div className="mt-1 flex justify-between font-mono-tabular text-[11px] text-[#6B778C]">
                  <span>3 s</span>
                  <span>15 s</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-hourly" className="text-[#D6DEEE]">
                    Shop owner hourly value (₹)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#FF9F1C]">
                    ₹{hourlyValue} / hr
                  </span>
                </div>
                <input
                  id="roi-hourly"
                  type="range"
                  min={50}
                  max={500}
                  step={10}
                  value={hourlyValue}
                  onChange={(e) => setHourlyValue(Number(e.target.value))}
                  className="vk-slider w-full"
                />
                <div className="mt-1 flex justify-between font-mono-tabular text-[11px] text-[#6B778C]">
                  <span>₹50</span>
                  <span>₹500</span>
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* Right: Computed Outputs + Pricing Assumption Block */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SpotlightCard className="p-6">
                <p className="text-xs text-[#A8B3C7]">Hours saved / month</p>
                <div className="mt-2 font-display text-4xl font-bold text-[#2DE2C5]">
                  <Counter value={roi.hoursSavedPerMonth} decimals={1} suffix=" hrs" live />
                </div>
                <p className="mt-2 font-mono-tabular text-[11px] text-[#6B778C]">
                  {roi.secondsSavedPerEntry}s saved × {entriesPerDay * 30} entries/mo
                </p>
              </SpotlightCard>

              <SpotlightCard className="p-6">
                <p className="text-xs text-[#A8B3C7]">Estimated ₹ value saved / month</p>
                <div className="mt-2 font-display text-4xl font-bold text-[#FF9F1C]">
                  <Counter value={Math.round(roi.valueSavedPerMonthInr)} prefix="₹" live />
                </div>
                <p className="mt-2 font-mono-tabular text-[11px] text-[#6B778C]">
                  At ₹{hourlyValue}/hr owner time value
                </p>
              </SpotlightCard>
            </div>

            {/* Error reduction block */}
            <SpotlightCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#A8B3C7]">Error reduction estimate (with voice read-back)</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#3DDC84]">
                    {roi.errorReductionPercent.toFixed(1)}% fewer mistakes
                  </p>
                </div>
                <div className="text-right font-mono-tabular text-xs text-[#A8B3C7]">
                  <p>Manual ({MANUAL_ERROR_RATE * 100}%): ~{Math.round(roi.manualErrorsPerMonth)} / mo</p>
                  <p className="text-[#3DDC84]">
                    Voice ({VOICE_ERROR_RATE * 100}%): ~{Math.round(roi.voiceErrorsPerMonth)} / mo
                  </p>
                </div>
              </div>
            </SpotlightCard>

            {/* Transparent Gemini API cost assumption block */}
            <SpotlightCard className="p-6" tone="teal">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-display text-base font-semibold text-[#F4F6FB]">
                    Estimated Gemini cost per transaction
                  </h4>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#A8B3C7]">
                    Formula: ({AUDIO_IN_SECONDS_PER_TX}s audio in + {AUDIO_OUT_SECONDS_PER_TX}s audio out) ÷ 60 × rate/min ={' '}
                    {roi.audioMinutesPerTx.toFixed(3)} min/tx
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label htmlFor="gemini-rate-input" className="sr-only">
                  Assumed Gemini Live per-minute rate in INR
                </label>
                <input
                  id="gemini-rate-input"
                  type="number"
                  min={0}
                  step="0.1"
                  value={ratePerMinRaw}
                  onChange={(e) => setRatePerMinRaw(e.target.value)}
                  placeholder="₹ 0.00 / min: set from current Google Cloud pricing"
                  className="w-full flex-1 rounded-xl border border-white/12 bg-[#05070D]/80 px-3.5 py-2.5 font-mono-tabular text-xs text-[#F4F6FB] placeholder:text-[#6B778C] focus:border-[#2DE2C5]"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#05070D]/70 px-4 py-3">
                {roi.costPerTransactionInr !== null && roi.monthlyGeminiCostInr !== null ? (
                  <>
                    <div>
                      <p className="text-[11px] text-[#6B778C]">Cost per transaction</p>
                      <p className="font-mono-tabular text-lg font-bold text-[#2DE2C5]">
                        ₹{roi.costPerTransactionInr.toFixed(2)} / tx
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6B778C]">Est. monthly API cost</p>
                      <p className="font-mono-tabular text-base font-semibold text-[#F4F6FB]">
                        ₹{Math.round(roi.monthlyGeminiCostInr).toLocaleString('en-IN')} / mo
                      </p>
                    </div>
                    {roi.paybackDays !== null && (
                      <div>
                        <p className="text-[11px] text-[#6B778C]">Payback period</p>
                        <p className="font-mono-tabular text-base font-semibold text-[#3DDC84]">
                          {roi.paybackDays < 1 ? '< 1 day' : `${roi.paybackDays.toFixed(1)} days`}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-[#A8B3C7]">
                    Add current pricing to compute cost and payback period.
                  </p>
                )}
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* Scale Strip */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-[24px] border border-white/10 bg-[#0A0F1A]/80 p-6 sm:grid-cols-3">
          <div className="flex flex-col">
            <span className="text-xs text-[#6B778C]">1 shop</span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-[#F4F6FB]">
              {roi.scaleHours.oneShop.toLocaleString('en-IN')} hrs/mo
            </span>
          </div>
          <div className="flex flex-col border-t border-white/8 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <span className="text-xs text-[#6B778C]">1,000 shops</span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-[#FF9F1C]">
              {roi.scaleHours.thousandShops.toLocaleString('en-IN')} hrs/mo
            </span>
          </div>
          <div className="flex flex-col border-t border-white/8 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <span className="text-xs text-[#6B778C]">1,00,000 shops</span>
            <span className="mt-1 font-mono-tabular text-2xl font-bold text-[#2DE2C5]">
              {roi.scaleHours.lakhShops.toLocaleString('en-IN')} hrs/mo
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-[#6B778C]">
          All figures are editable assumptions for illustration, not measured results.
        </p>
      </div>
    </section>
  );
}
