/**
 * Safe Mathematical Parser & Evaluator
 * ------------------------------------
 * Pure recursive-descent tokenizer, AST parser, exact BigInt rational arithmetic,
 * and safe multi-point algebraic expression comparator.
 * NEVER uses eval(), new Function(), or dynamic code execution.
 */

export interface Rational {
  num: bigint;
  den: bigint; // always positive, reduced
}

function absBigInt(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function makeRational(num: bigint, den: bigint = 1n): Rational {
  if (den === 0n) {
    throw new MathParseError('division_by_zero', 'Division by zero is undefined.');
  }
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = den < 0n ? -1n : 1n;
  const g = gcdBigInt(num, den);
  return {
    num: (sign * num) / g,
    den: (sign * den) / g,
  };
}

export function addRat(a: Rational, b: Rational): Rational {
  return makeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subRat(a: Rational, b: Rational): Rational {
  return makeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulRat(a: Rational, b: Rational): Rational {
  return makeRational(a.num * b.num, a.den * b.den);
}

export function divRat(a: Rational, b: Rational): Rational {
  if (b.num === 0n) {
    throw new MathParseError('division_by_zero', 'Cannot divide by zero.');
  }
  return makeRational(a.num * b.den, a.den * b.num);
}

export function powRat(base: Rational, exp: Rational): Rational {
  if (exp.den !== 1n) {
    throw new MathParseError('unsupported_format', 'Fractional exponents are not supported in exact rational mode.');
  }
  const e = Number(exp.num);
  if (!Number.isInteger(e) || Math.abs(e) > 20) {
    throw new MathParseError('unsupported_format', 'Exponent is outside supported bounds (-20 to 20).');
  }
  if (e === 0) return { num: 1n, den: 1n };
  if (e < 0) {
    if (base.num === 0n) throw new MathParseError('division_by_zero', 'Zero cannot be raised to a negative power.');
    const p = BigInt(-e);
    return makeRational(base.den ** p, base.num ** p);
  }
  const p = BigInt(e);
  return makeRational(base.num ** p, base.den ** p);
}

export function ratEqual(a: Rational, b: Rational): boolean {
  return a.num === b.num && a.den === b.den;
}

export function ratToNumber(r: Rational): number {
  return Number(r.num) / Number(r.den);
}

export class MathParseError extends Error {
  code:
    | 'empty'
    | 'invalid_chars'
    | 'unbalanced_parens'
    | 'division_by_zero'
    | 'unsupported_format'
    | 'parse_error';

  constructor(
    code:
      | 'empty'
      | 'invalid_chars'
      | 'unbalanced_parens'
      | 'division_by_zero'
      | 'unsupported_format'
      | 'parse_error',
    message: string
  ) {
    super(message);
    this.code = code;
    this.name = 'MathParseError';
  }
}

export function decimalStringToRational(str: string): Rational {
  const cleaned = str.trim();
  if (!cleaned.includes('.')) {
    return makeRational(BigInt(cleaned), 1n);
  }
  const [intPart, fracPart = ''] = cleaned.split('.');
  const digits = (intPart || '0') + fracPart;
  const den = 10n ** BigInt(fracPart.length);
  return makeRational(BigInt(digits), den);
}

/** Normalize Unicode minus, multiplication, division, superscripts, and whitespace */
export function normalizeMathInput(raw: string): string {
  return raw
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/[×·•]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/⁰/g, '^0')
    .replace(/¹/g, '^1')
    .replace(/π/g, 'pi')
    .replace(/°/g, '')
    .replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/\s+/g, ' ');
}

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

const ALLOWED_FUNCTIONS = new Set(['sqrt', 'abs']);
const ALLOWED_CONSTANTS = new Set(['pi']);

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) {
          throw new MathParseError('parse_error', 'Invalid number format with multiple decimal points.');
        }
        numStr += input[i++];
      }
      if (numStr === '.') {
        throw new MathParseError('parse_error', 'Standalone decimal point is not a valid number.');
      }
      if (numStr.startsWith('.')) numStr = '0' + numStr;
      if (numStr.endsWith('.')) numStr = numStr.slice(0, -1);
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i++];
      }
      const lower = ident.toLowerCase();
      if (ALLOWED_FUNCTIONS.has(lower) || ALLOWED_CONSTANTS.has(lower)) {
        tokens.push({ type: 'IDENT', value: lower });
      } else {
        // Split multi-letter algebraic products like "xy" or "ab" into individual single-letter variables
        for (const c of lower) {
          tokens.push({ type: 'IDENT', value: c });
        }
      }
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    if (ch === '(' || ch === '[') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }

    if (ch === ')' || ch === ']') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',' });
      i++;
      continue;
    }

    throw new MathParseError('invalid_chars', `Unsupported character "${ch}". Use numbers, variables, +, -, *, /, ^, and parentheses.`);
  }

  // Insert implicit multiplication tokens where mathematically standard:
  // e.g., 2x -> 2 * x, 2(x+1) -> 2 * (x+1), (x+1)(x-1) -> (x+1)*(x-1), x y -> x * y, x(y) -> x*(y)
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' ||
        prev.type === 'RPAREN' ||
        (prev.type === 'IDENT' && !ALLOWED_FUNCTIONS.has(prev.value));
      const currStartsValue =
        curr.type === 'IDENT' || curr.type === 'LPAREN' || curr.type === 'NUMBER';

      // Don't insert * between number and fraction-like things; only insert for variable/paren combinations
      if (
        prevEndsValue &&
        currStartsValue &&
        !(prev.type === 'NUMBER' && curr.type === 'NUMBER')
      ) {
        expanded.push({ type: 'OP', value: '*' });
      }
    }
    expanded.push(curr);
  }

  expanded.push({ type: 'EOF', value: '' });
  return expanded;
}

export type ASTNode =
  | { type: 'number'; raw: string; value: number }
  | { type: 'var'; name: string }
  | { type: 'const'; name: string }
  | { type: 'unary'; op: '-' | '+'; operand: ASTNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ASTNode; right: ASTNode }
  | { type: 'call'; fn: string; arg: ASTNode };

export function parseExpression(rawInput: string): { ast: ASTNode; variables: string[] } {
  const normalized = normalizeMathInput(rawInput);
  if (!normalized) {
    throw new MathParseError('empty', 'Please enter an answer before submitting.');
  }

  // Handle mixed fraction like "1 1/2" or "-2 3/4"
  const mixedMatch = normalized.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = BigInt(mixedMatch[1]);
    const num = BigInt(mixedMatch[2]);
    const den = BigInt(mixedMatch[3]);
    if (den === 0n) throw new MathParseError('division_by_zero', 'Fraction denominator cannot be zero.');
    const combined = whole < 0n ? -(absBigInt(whole) * den + num) : whole * den + num;
    return {
      ast: {
        type: 'binary',
        op: '/',
        left: { type: 'number', raw: combined.toString(), value: Number(combined) },
        right: { type: 'number', raw: den.toString(), value: Number(den) },
      },
      variables: [],
    };
  }

  const tokens = tokenize(normalized);
  let pos = 0;
  const vars = new Set<string>();
  let parenDepth = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): ASTNode {
    let left = parseMulDiv();
    while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value as '+' | '-';
      const right = parseMulDiv();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  function parseMulDiv(): ASTNode {
    let left = parseUnary();
    while (peek().type === 'OP' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value as '*' | '/';
      const right = parseUnary();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  function parseUnary(): ASTNode {
    if (peek().type === 'OP' && (peek().value === '-' || peek().value === '+')) {
      const op = consume().value as '-' | '+';
      const operand = parseUnary();
      return { type: 'unary', op, operand };
    }
    return parsePower();
  }

  function parsePower(): ASTNode {
    let base = parsePrimary();
    if (peek().type === 'OP' && peek().value === '^') {
      consume();
      // Right-associative power with unary sign support (e.g., x^-2)
      const exponent = parseUnary();
      base = { type: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): ASTNode {
    const tok = peek();

    if (tok.type === 'NUMBER') {
      consume();
      return { type: 'number', raw: tok.value, value: Number(tok.value) };
    }

    if (tok.type === 'IDENT') {
      consume();
      if (ALLOWED_FUNCTIONS.has(tok.value)) {
        if (peek().type !== 'LPAREN') {
          throw new MathParseError('parse_error', `Function "${tok.value}" requires parentheses, e.g. ${tok.value}(4).`);
        }
        consume();
        parenDepth++;
        const arg = parseAddSub();
        if (peek().type !== 'RPAREN') {
          throw new MathParseError('unbalanced_parens', 'Missing closing parenthesis ")".');
        }
        consume();
        parenDepth--;
        return { type: 'call', fn: tok.value, arg };
      }
      if (ALLOWED_CONSTANTS.has(tok.value)) {
        return { type: 'const', name: tok.value };
      }
      vars.add(tok.value);
      return { type: 'var', name: tok.value };
    }

    if (tok.type === 'LPAREN') {
      consume();
      parenDepth++;
      const inner = parseAddSub();
      if (peek().type !== 'RPAREN') {
        throw new MathParseError('unbalanced_parens', 'Missing closing parenthesis ")".');
      }
      consume();
      parenDepth--;
      return inner;
    }

    if (tok.type === 'RPAREN') {
      throw new MathParseError('unbalanced_parens', 'Unexpected closing parenthesis ")".');
    }

    throw new MathParseError('parse_error', 'Could not understand that expression. Check your operators and numbers.');
  }

  const ast = parseAddSub();
  if (parenDepth !== 0) {
    throw new MathParseError('unbalanced_parens', 'Parentheses are not balanced.');
  }
  if (peek().type !== 'EOF') {
    throw new MathParseError('parse_error', 'Unexpected extra text in your answer.');
  }

  return { ast, variables: Array.from(vars).sort() };
}

export function evaluateASTExact(node: ASTNode): Rational {
  switch (node.type) {
    case 'number':
      return decimalStringToRational(node.raw);
    case 'unary': {
      const val = evaluateASTExact(node.operand);
      return node.op === '-' ? { num: -val.num, den: val.den } : val;
    }
    case 'binary': {
      const l = evaluateASTExact(node.left);
      const r = evaluateASTExact(node.right);
      if (node.op === '+') return addRat(l, r);
      if (node.op === '-') return subRat(l, r);
      if (node.op === '*') return mulRat(l, r);
      if (node.op === '/') return divRat(l, r);
      return powRat(l, r);
    }
    default:
      throw new MathParseError('unsupported_format', 'Expression contains non-rational components.');
  }
}

export function evaluateASTFloat(node: ASTNode, env: Record<string, number>): number {
  switch (node.type) {
    case 'number':
      return node.value;
    case 'const':
      return node.name === 'pi' ? Math.PI : NaN;
    case 'var':
      return env[node.name] ?? NaN;
    case 'unary': {
      const val = evaluateASTFloat(node.operand, env);
      return node.op === '-' ? -val : val;
    }
    case 'binary': {
      const l = evaluateASTFloat(node.left, env);
      const r = evaluateASTFloat(node.right, env);
      if (node.op === '+') return l + r;
      if (node.op === '-') return l - r;
      if (node.op === '*') return l * r;
      if (node.op === '/') {
        if (Math.abs(r) < 1e-12) throw new MathParseError('division_by_zero', 'Division by zero encountered.');
        return l / r;
      }
      return Math.pow(l, r);
    }
    case 'call': {
      const arg = evaluateASTFloat(node.arg, env);
      if (node.fn === 'sqrt') {
        if (arg < 0) return NaN;
        return Math.sqrt(arg);
      }
      if (node.fn === 'abs') return Math.abs(arg);
      return NaN;
    }
  }
}

const SAMPLE_POINTS = [1.37, -2.19, 3.41, 0.73, -1.61, 2.83, 4.17, -0.59, 5.11];

/**
 * Checks whether two parsed algebraic ASTs are mathematically equivalent
 * across deterministic non-trivial sample points. Safe & immune to code injection.
 */
export function areASTsAlgebraicallyEquivalent(
  a: { ast: ASTNode; variables: string[] },
  b: { ast: ASTNode; variables: string[] }
): boolean {
  const allVars = Array.from(new Set([...a.variables, ...b.variables])).sort();
  if (allVars.length === 0) {
    try {
      return ratEqual(evaluateASTExact(a.ast), evaluateASTExact(b.ast));
    } catch {
      const va = evaluateASTFloat(a.ast, {});
      const vb = evaluateASTFloat(b.ast, {});
      return Number.isFinite(va) && Number.isFinite(vb) && Math.abs(va - vb) <= 1e-6 * Math.max(1, Math.abs(vb));
    }
  }

  let matchedCount = 0;
  for (let trial = 0; trial < 10; trial++) {
    const env: Record<string, number> = {};
    allVars.forEach((v, idx) => {
      env[v] = SAMPLE_POINTS[(trial * 3 + idx * 2) % SAMPLE_POINTS.length] + (trial * 0.13) * (idx % 2 === 0 ? 1 : -1);
    });
    try {
      const va = evaluateASTFloat(a.ast, env);
      const vb = evaluateASTFloat(b.ast, env);
      if (!Number.isFinite(va) || !Number.isFinite(vb)) {
        // Domain boundary mismatch (e.g., sqrt of negative on one side)
        continue;
      }
      const tol = 1e-5 * Math.max(1, Math.abs(va), Math.abs(vb));
      if (Math.abs(va - vb) > tol) return false;
      matchedCount++;
    } catch {
      continue;
    }
  }

  return matchedCount >= 5;
}
