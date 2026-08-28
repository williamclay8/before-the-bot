import { excerpt, normalize, tokens } from '../lib/text'

export function genericAnswer(prompt: string): string {
  const p = prompt.trim() || 'the question'
  const n = normalize(p)
  const key = tokens(p).slice(0, 8).join(', ') || 'the core claim'

  if (/should |or |decide|whether/.test(n)) {
    return `Treat this as a decision rule, not a preference.

State the option you would choose if you had to commit in the next hour, then name the two or three variables that would reverse it. Do not average the options. Averaging is how judgment hides.

For “${excerpt(p, 140)}”, the useful move is to price the cost of being wrong in each direction, then pick the path whose failure is cheaper or reversible. If a critical number is missing — rate, hours, buyer, deadline — the answer is a trigger: what you do now, and the threshold that forces a switch.

A coherent call sounds like: do X unless Y is true; measure Y by Z. Anything vaguer is still waiting for the machine to decide.`
  }

  if (/fail|risk|wrong|threat|weak/.test(n)) {
    return `The strongest failure mode is usually not the dramatic one. It is the quiet assumption that never gets a test.

On “${excerpt(p, 140)}”, look for the sentence that must be true for the rest to matter — demand, capacity, timing, or a person who can say yes. If that sentence is untested, more analysis around ${key} is decoration.

Name the failure that ends the project even if everything else goes well. Then ask what evidence in a short window would show that failure is already in motion. If you cannot name that evidence, you do not yet have a risk; you have a mood.`
  }

  if (/why|reason|strongest/.test(n)) {
    return `A strong reason is load-bearing: if it falls, the rest of the argument follows it.

For “${excerpt(p, 140)}”, prefer one mechanism over a list. Lists feel complete and decide nothing. The mechanism should point at an actor, an incentive, and a constraint — who moves, why they would not, and what would change their mind.

If several reasons seem equal, the hidden one is usually distribution, timing, or a missing number rather than a missing slogan.`
  }

  return `Answer as a committed judgment with an exit condition.

Prompt: “${excerpt(p, 160)}”
Take a position on ${key}. Support it with the fewest facts that would still convince a skeptical operator. Qualify what you do not know. Then state the next measurement that would change the call.

The machine’s job after you lock is comparison, not permission. Independent thought means you can live with the sentence you wrote if the other side disagrees.`
}
