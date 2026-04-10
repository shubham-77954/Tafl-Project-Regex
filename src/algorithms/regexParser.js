/**
 * regexParser.js
 * 
 * Tokenizer and Recursive Descent Parser for Regular Expressions.
 * Converts a regex string into an Abstract Syntax Tree (AST).
 * 
 * Supported operators:
 *   - Union:         a|b
 *   - Concatenation: ab  (implicit)
 *   - Kleene Star:   a*
 *   - Kleene Plus:   a+  (sugar for aa*)
 *   - Optional:      a?  (sugar for a|ε)
 *   - Parentheses:   (a|b)
 *   - Epsilon:       ε or eps
 * 
 * Grammar (in order of precedence, lowest to highest):
 *   Expression → Term ('|' Term)*
 *   Term       → Factor Factor*
 *   Factor     → Atom ('*' | '+' | '?')*
 *   Atom       → char | '(' Expression ')'
 * 
 * AST Node Types:
 *   { type: 'char',    value: 'a' }
 *   { type: 'epsilon' }
 *   { type: 'union',   left, right }
 *   { type: 'concat',  left, right }
 *   { type: 'star',    child }
 */

// ─── Token Types ──────────────────────────────────────────────
const TokenType = {
  CHAR:   'CHAR',
  UNION:  'UNION',
  STAR:   'STAR',
  PLUS:   'PLUS',
  QMARK:  'QMARK',
  LPAREN: 'LPAREN',
  RPAREN: 'RPAREN',
  EOF:    'EOF',
};

/**
 * Tokenizer — converts regex string into an array of tokens.
 * Inserts explicit CONCAT tokens where implicit concatenation occurs.
 */
function tokenize(regex) {
  const tokens = [];
  let i = 0;

  while (i < regex.length) {
    const ch = regex[i];

    switch (ch) {
      case '|':
        tokens.push({ type: TokenType.UNION, value: '|' });
        break;
      case '*':
        tokens.push({ type: TokenType.STAR, value: '*' });
        break;
      case '+':
        tokens.push({ type: TokenType.PLUS, value: '+' });
        break;
      case '?':
        tokens.push({ type: TokenType.QMARK, value: '?' });
        break;
      case '(':
        tokens.push({ type: TokenType.LPAREN, value: '(' });
        break;
      case ')':
        tokens.push({ type: TokenType.RPAREN, value: ')' });
        break;
      case '\\':
        // Escape next character — treat it as a literal
        i++;
        if (i < regex.length) {
          tokens.push({ type: TokenType.CHAR, value: regex[i] });
        }
        break;
      case 'ε':
        tokens.push({ type: TokenType.CHAR, value: 'ε' });
        break;
      default:
        if (ch.trim() === '') {
          // Skip whitespace
          break;
        }
        tokens.push({ type: TokenType.CHAR, value: ch });
        break;
    }
    i++;
  }

  tokens.push({ type: TokenType.EOF, value: null });
  return tokens;
}

/**
 * Recursive Descent Parser
 * Parses tokens into an AST following the grammar.
 */
class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek() {
    return this.tokens[this.pos];
  }

  consume(expectedType) {
    const token = this.peek();
    if (expectedType && token.type !== expectedType) {
      throw new Error(
        `Parse error: expected ${expectedType} but got ${token.type} ('${token.value}') at position ${this.pos}`
      );
    }
    this.pos++;
    return token;
  }

  /**
   * Expression → Term ('|' Term)*
   */
  parseExpression() {
    let node = this.parseTerm();

    while (this.peek().type === TokenType.UNION) {
      this.consume(TokenType.UNION);
      const right = this.parseTerm();
      node = { type: 'union', left: node, right };
    }

    return node;
  }

  /**
   * Term → Factor Factor*
   * Concatenation is implicit — two factors next to each other.
   */
  parseTerm() {
    let node = this.parseFactor();

    // A factor can start with CHAR or LPAREN
    while (
      this.peek().type === TokenType.CHAR ||
      this.peek().type === TokenType.LPAREN
    ) {
      const right = this.parseFactor();
      node = { type: 'concat', left: node, right };
    }

    return node;
  }

  /**
   * Factor → Atom ('*' | '+' | '?')*
   */
  parseFactor() {
    let node = this.parseAtom();

    while (
      this.peek().type === TokenType.STAR ||
      this.peek().type === TokenType.PLUS ||
      this.peek().type === TokenType.QMARK
    ) {
      const op = this.consume();
      if (op.type === TokenType.STAR) {
        node = { type: 'star', child: node };
      } else if (op.type === TokenType.PLUS) {
        // a+ = a · a*
        node = { type: 'concat', left: node, right: { type: 'star', child: structuredClone(node) } };
      } else if (op.type === TokenType.QMARK) {
        // a? = a | ε
        node = { type: 'union', left: node, right: { type: 'epsilon' } };
      }
    }

    return node;
  }

  /**
   * Atom → char | '(' Expression ')'
   */
  parseAtom() {
    const token = this.peek();

    if (token.type === TokenType.CHAR) {
      this.consume();
      if (token.value === 'ε') {
        return { type: 'epsilon' };
      }
      return { type: 'char', value: token.value };
    }

    if (token.type === TokenType.LPAREN) {
      this.consume(TokenType.LPAREN);
      const node = this.parseExpression();
      this.consume(TokenType.RPAREN);
      return node;
    }

    throw new Error(
      `Parse error: unexpected token ${token.type} ('${token.value}') at position ${this.pos}`
    );
  }

  parse() {
    if (this.peek().type === TokenType.EOF) {
      // Empty regex = epsilon
      return { type: 'epsilon' };
    }
    const ast = this.parseExpression();
    if (this.peek().type !== TokenType.EOF) {
      throw new Error(
        `Parse error: unexpected token '${this.peek().value}' at position ${this.pos} (expected end of input)`
      );
    }
    return ast;
  }
}

/**
 * Main entry point: parse a regex string into an AST.
 * @param {string} regex - The regular expression string
 * @returns {object} AST node
 */
export function parseRegex(regex) {
  const tokens = tokenize(regex);
  const parser = new Parser(tokens);
  return parser.parse();
}

/**
 * Convert AST back to a readable regex string (for display).
 */
export function astToString(node) {
  if (!node) return '';

  switch (node.type) {
    case 'char':
      return node.value;
    case 'epsilon':
      return 'ε';
    case 'union': {
      const l = astToString(node.left);
      const r = astToString(node.right);
      return `(${l}|${r})`;
    }
    case 'concat': {
      const l = astToString(node.left);
      const r = astToString(node.right);
      return `${l}${r}`;
    }
    case 'star': {
      const c = astToString(node.child);
      if (node.child.type === 'char' || node.child.type === 'epsilon') {
        return `${c}*`;
      }
      return `(${c})*`;
    }
    default:
      return '';
  }
}

/**
 * Extract the alphabet from an AST.
 */
export function extractAlphabet(ast) {
  const symbols = new Set();

  function walk(node) {
    if (!node) return;
    if (node.type === 'char') {
      symbols.add(node.value);
    } else if (node.type === 'union' || node.type === 'concat') {
      walk(node.left);
      walk(node.right);
    } else if (node.type === 'star') {
      walk(node.child);
    }
  }

  walk(ast);
  return symbols;
}

export { TokenType, tokenize };
