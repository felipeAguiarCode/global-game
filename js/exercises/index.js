// Registro dos tipos de exercício. Interface comum de cada mount(root, ex, ctx):
// { isReady(), getAnswer(), onKey(event) → boolean, reveal(result), auto? }

import { mountMultipleChoice, mountEmoji } from './choice.js';
import { mountWordBank, mountType, mountListen, mountFill, mountSequence } from './build.js';
import { mountMatch } from './match.js';

export const EXERCISES = {
  mc: mountMultipleChoice,
  emoji: mountEmoji,
  wordbank: mountWordBank,
  type: mountType,
  listen: mountListen,
  fill: mountFill,
  sequence: mountSequence,
  match: mountMatch,
};
