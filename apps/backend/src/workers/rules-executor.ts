import type { Rule, RuleResult, RuleSnapshot } from '../types.js';

export async function executeRuleWithTimeout(
  rule: Rule,
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<RuleResult> {
  return Promise.race([
    executeRule(rule, payload),
    new Promise<RuleResult>((_, reject) =>
      setTimeout(() => reject(new Error(`Rule timeout after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

function executeRule(rule: Rule, payload: Record<string, unknown>): RuleResult {
  try {
    const conditionFn = new Function('payload', `return ${rule.condition}`) as (
      p: Record<string, unknown>
    ) => boolean;

    const conditionResult = conditionFn(payload);

    if (!conditionResult) {
      return {
        rule_id: rule.id,
        success: true,
        executed: false,
        reason: 'condition_not_met',
      };
    }

    const actionFn = new Function('payload', rule.action) as (
      p: Record<string, unknown>
    ) => unknown;

    const result = actionFn(payload);

    return {
      rule_id: rule.id,
      success: true,
      executed: true,
      result,
    };
  } catch (error) {
    return {
      rule_id: rule.id,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export function createRuleSnapshot(rules: Rule[]): RuleSnapshot[] {
  return rules.map((rule) => ({
    id: rule.id,
    name: rule.name,
    condition: rule.condition,
  }));
}
