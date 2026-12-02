import A from './algebra';
import F from './functions';
import C from './calculus';
import LN from './lnfrac';
import type { Item } from './types';
export const G: Record<string, (...a: any[]) => Item> = { ...A, ...F, ...C, ...LN };
export type { Item };
