import { describe, it, expect } from 'vitest';
import { deterministicEngine } from './engine';
import { analyzeInvestment } from '@/lib/calculations';
import { scoreInvestment } from '@/lib/scoring';
import { aedToFils } from '@/lib/money';
import type { AssistantContext } from './engine';

const AED = aedToFils;

const result = analyzeInvestment({
  locationId: 'dubai-marina',
  propertyPrice: AED(2_000_000),
  annualRent: AED(140_000),
  annualExpenses: AED(30_000),
  purchaseType: 'mortgage',
  mortgage: { downPayment: AED(500_000), annualRatePct: 4.25, tenureYears: 25 },
});
const ctx: AssistantContext = { result, score: scoreInvestment(result) };

describe('assistant engine — intent routing', () => {
  it('answers "what is ROI" with definitions, plus the user\u2019s numbers in context', () => {
    const reply = deterministicEngine.respond('What is ROI?', ctx);
    expect(reply.text).toContain('return on investment');
    expect(reply.text).toContain('7.00%'); // gross on 140k/2M
  });

  it('answers "what is ROE" and explains debt servicing', () => {
    const reply = deterministicEngine.respond('what is roe', ctx);
    expect(reply.text.toLowerCase()).toContain('debt servicing');
    expect(reply.text).toContain('AED 500,000');
  });

  it('routes difference questions above the individual definitions', () => {
    const reply = deterministicEngine.respond('What is the difference between ROI and ROE?', ctx);
    expect(reply.text).toContain('describes the asset');
    expect(reply.text).toContain('describes your position');
  });

  it('explains the user\u2019s own results with location and verdict', () => {
    const reply = deterministicEngine.respond('Explain my results', ctx);
    expect(reply.text).toContain('Dubai Marina');
    expect(reply.text).toContain(`${ctx.score.score}/100`);
  });

  it('assesses leverage against the user\u2019s actual ROE vs net ROI', () => {
    const reply = deterministicEngine.respond('Is leverage helping me here?', ctx);
    expect(reply.text).toMatch(/working for you|costing you/);
  });

  it('describes score methodology with the documented weights', () => {
    const reply = deterministicEngine.respond('How is the score calculated?', null);
    expect(reply.text).toContain('50%');
    expect(reply.text).toContain('30%');
    expect(reply.text).toContain('20%');
  });
});

describe('assistant engine — guardrails', () => {
  it('declines to make buy/sell recommendations', () => {
    const reply = deterministicEngine.respond('Should I buy this property? Is it worth it?', ctx);
    expect(reply.text).toContain("can't tell you whether to buy");
    expect(reply.text).toContain('licensed advisor');
  });

  it('handles missing context without inventing an analysis', () => {
    const reply = deterministicEngine.respond('Explain my results', null);
    expect(reply.text).toContain("don't have an analysis open");
  });

  it('falls back honestly on unrelated queries, stating its scope', () => {
    const reply = deterministicEngine.respond('What will Dubai prices do next year?', null);
    expect(reply.text).toContain("don't provide market predictions");
  });

  it('always supplies follow-up suggestions', () => {
    for (const q of ['what is roi', 'random gibberish', 'explain my results']) {
      expect(deterministicEngine.respond(q, ctx).followUps.length).toBeGreaterThan(0);
    }
  });

  it('greets differently with and without an open analysis', () => {
    expect(deterministicEngine.greeting(ctx).text).toContain(String(ctx.score.score));
    expect(deterministicEngine.greeting(null).text).toContain('once you run an analysis');
  });
});
