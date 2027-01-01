// Makes ffish-es6 0.7.10 run where building code from text is blocked (Cloudflare Workers,
// or a browser page whose content policy has no 'unsafe-eval').
// Swaps three Emscripten helpers that use new Function for plain closures. Rules are untouched.
// Usage: node scripts/patch-ffish.mjs [path/to/ffish.js]   Safe to run twice.
import fs from 'node:fs';
const file = process.argv[2] ?? 'node_modules/ffish-es6/ffish.js';
let s = fs.readFileSync(file, 'utf8');
const MARK = '/* mca: no eval */';
if (s.includes(MARK)) { console.log('ffish already patched'); process.exit(0); }

// Finds a whole function by counting braces, skipping strings.
function span(name) {
  const start = s.indexOf(`function ${name}(`);
  if (start < 0 || s.indexOf(`function ${name}(`, start + 1) >= 0) throw new Error(`${name}: expected exactly one. Has ffish been updated?`);
  let depth = 0, quote = '';
  for (let i = s.indexOf('{', start); i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return [start, i + 1];
  }
  throw new Error(`${name}: no end found`);
}
function swap(name, code) { const [a, b] = span(name); s = s.slice(0, a) + code + s.slice(b); }

swap('createNamedFunction', `function createNamedFunction(name,body){name=makeLegalFunctionName(name);var f=function(){return body.apply(this,arguments)};Object.defineProperty(f,"name",{value:name});return f}`);

swap('craftInvokerFunction', `function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc){var argCount=argTypes.length;if(argCount<2){throwBindingError("argTypes array size mismatch! Must at least get return value and 'this' types!")}var isMethod=argTypes[1]!==null&&classType!==null;var stack=false;for(var i=1;i<argCount;++i){if(argTypes[i]!==null&&argTypes[i].destructorFunction===undefined){stack=true;break}}var returns=argTypes[0].name!=="void";return function(){if(arguments.length!==argCount-2){throwBindingError("function "+humanName+" called with "+arguments.length+" arguments, expected "+(argCount-2)+" args!")}var destructors=stack?[]:null;var wired=[cppTargetFunc];if(isMethod){wired.push(argTypes[1].toWireType(destructors,this))}for(var i=0;i<argCount-2;++i){wired.push(argTypes[i+2].toWireType(destructors,arguments[i]))}var rv=cppInvokerFunc.apply(null,wired);if(stack){runDestructors(destructors)}else{for(var i=isMethod?1:2;i<argCount;++i){if(argTypes[i].destructorFunction!==null){argTypes[i].destructorFunction(wired[isMethod?i:i-1])}}}if(returns){return argTypes[0].fromWireType(rv)}}}`);

const [a, b] = span('embind__requireFunction');
let body = s.slice(a, b);
const ms = body.indexOf('function makeDynCaller('), me = body.indexOf('(dynCall,rawFunction)}', ms);
if (ms < 0 || me < 0) throw new Error('makeDynCaller not found. Has ffish been updated?');
body = body.slice(0, ms) + `function makeDynCaller(dynCall){return function(){return dynCall.apply(null,[rawFunction].concat(Array.prototype.slice.call(arguments)))}}` + body.slice(me + '(dynCall,rawFunction)}'.length);
s = s.slice(0, a) + body + s.slice(b);

if (/new Function\(|new_\(Function/.test(s)) throw new Error('Some generated code is left');
fs.writeFileSync(file, MARK + s);
console.log('ffish patched');
