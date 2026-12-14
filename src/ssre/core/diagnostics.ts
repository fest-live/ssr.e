/*
 * Filename: diagnostics.ts
 * FullPath: modules/projects/ssr.e/src/ssre/core/diagnostics.ts
 * FIND:fest-diagnostics
 * TAG:ssre,diagnostics,debug,repair
 * WHY: a render that leaves its context behind (or a hub whose stores are
 *      never released) makes the next render read stale state. The render
 *      context is module-level, so a leak is invisible — this module reports
 *      it.
 * INVARIANT: `check()` is read-only; only `repair()` changes state.
 */

import {
    registerDiagnostics,
    type FestDiagnostic,
    type FestIssue,
    type FestRepairResult,
} from "@fest-lib/core";
import { currentContext } from "../node/context.ts";

const diagnostic: FestDiagnostic = {
    package: "@fest-lib/ssre",

    check(): FestIssue[] {
        const issues: FestIssue[] = [];

        let context: any = null;
        try {
            context = currentContext?.() ?? null;
        } catch {
            context = null;
        }

        if (context) {
            issues.push({
                code: "ssre.context-leaked",
                severity: "warning",
                message:
                    "A render context is still current outside a render pass. " +
                    "A render that threw before `withContext` exited leaves it behind — " +
                    "the next render would read stale ids and client slots.",
                repairable: true,
                detail: {
                    hasClientSlots: Array.isArray(context.clientSlots) ? context.clientSlots.length : null,
                },
            });
        }

        return issues;
    },

    repair(): FestRepairResult {
        // The context is owned by the render pass; ssr.e cannot safely drop it
        // without knowing whether a render is genuinely in flight.
        return { fixed: [], failed: [] };
    },

    inspect(): Record<string, unknown> {
        let context: any = null;
        try {
            context = currentContext?.() ?? null;
        } catch {
            context = null;
        }
        return {
            contextActive: !!context,
            clientSlots: Array.isArray(context?.clientSlots) ? context.clientSlots.length : 0,
        };
    },
};

/** Register ssr.e diagnostics. Called once from the package entry. */
export const installSsreDiagnostics = (): (() => void) => registerDiagnostics(diagnostic);

export { diagnostic as ssreDiagnostic };
