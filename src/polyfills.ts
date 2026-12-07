// three (0.187+) pri učitavanju CJS builda zove process.emitWarning, koji u React Nativeu
// ne postoji. Bez ovoga aplikacija na Androidu pada odmah na startu (bijeli ekran).
// Mora se importovati prije svega ostalog (prvi import u index.ts).
const proc = (globalThis as { process?: { emitWarning?: unknown } }).process;
if (proc && typeof proc.emitWarning !== 'function') {
  proc.emitWarning = () => {};
}

export {};
