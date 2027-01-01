// src/lib/rules/index.ts uses this. The server takes only its types from there.
declare module '*.wasm?url' {
	const address: string;
	export default address;
}
