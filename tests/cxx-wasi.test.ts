import { describe, expect, it } from 'vitest';
import { runWasi } from '../src/cxx/wasi';

// libc 없이 WASI 함수만 부르는 작은 프로그램(clang -nostdlib로 만든 1KB 남짓한 wasm).
// 표준 입력을 읽어 "echo:"를 붙여 내보내고, 표준 오류에 "warn"을 쓰고, 읽은 바이트 수로 끝난다.
// 입력이 L로 시작하면 끝없이 출력하고, T로 시작하면 trap으로 멈춘다.
const FIXTURE =
  'AGFzbQEAAAABEANgBH9/f38Bf2ABfwBgAAACZwMWd2FzaV9zbmFwc2hvdF9wcmV2aWV3MQdmZF9yZWFkAAAWd2FzaV9zbmFwc2hvdF9wcmV2aWV3MQhmZF93cml0ZQAAFndhc2lfc25hcHNob3RfcHJldmlldzEJcHJvY19leGl0AAEDAgECBQMBAAIGCAF/AUGAgAQLBxMCBm1lbW9yeQIABl9zdGFydAADCocCAYQCAQN/I4CAgIAAQTBrIgAkgICAgAAgAEEAKQOAgISAADcDKCAAQQA2AiRBACAAQShqQQEgAEEkahCAgICAABogAEGggISAADYCGCAAQQU2AhQgAEGNgISAADYCECAAIAAoAiQ2AhxBASAAQRBqQQIgAEEgahCBgICAABogAEEAKQOYgISAADcDCEECIABBCGpBASAAQSBqEIGAgIAAGkEALQCggISAACEBAkAgACgCJCICRQ0AIAFB/wFxQcwARw0AA0BBASAAQRBqQQEgAEEgahCBgICAABoMAAsLAkAgAkUNACABQf8BcUHUAEcNAAALIAIQgoCAgAAgAEEwaiSAgICAAAsLKAEAQYCABAsgIAABAEAAAAB3YXJuAGVjaG86AAAAAAAACAABAAQAAAAAWARuYW1lAAgHZngud2FzbQEnBAAHZmRfcmVhZAEIZmRfd3JpdGUCCXByb2NfZXhpdAMGX3N0YXJ0BxIBAA9fX3N0YWNrX3BvaW50ZXIJCgEABy5yb2RhdGEAeglwcm9kdWNlcnMBDHByb2Nlc3NlZC1ieQEFY2xhbmdaMjIuMS42IChodHRwczovL2NvZGViZXJnLm9yZy9Zb1dBU1AvbGx2bS1wcm9qZWN0IGE4OTgyZDMwM2M0OWE5ZTlmMGVjNjZmZDJhYjZkZTIxODBmNThjY2MpAJQBD3RhcmdldF9mZWF0dXJlcwgrC2J1bGstbWVtb3J5Kw9idWxrLW1lbW9yeS1vcHQrFmNhbGwtaW5kaXJlY3Qtb3ZlcmxvbmcrCm11bHRpdmFsdWUrD211dGFibGUtZ2xvYmFscysTbm9udHJhcHBpbmctZnB0b2ludCsPcmVmZXJlbmNlLXR5cGVzKwhzaWduLWV4dA==';
const module = new WebAssembly.Module(Uint8Array.from(atob(FIXTURE), (c) => c.charCodeAt(0)));

describe('runWasi', () => {
  it('표준 입력을 읽고 출력과 오류, 종료 코드를 돌려준다', () => {
    const r = runWasi(module, { stdin: 'hi\n' });
    expect(r).toEqual({ stdout: 'echo:hi\n', stderr: 'warn', exitCode: 3 });
  });

  it('입력이 없으면 0바이트를 읽는다', () => {
    expect(runWasi(module).exitCode).toBe(0);
  });

  it('출력이 상한을 넘으면 멈춘다', () => {
    const r = runWasi(module, { stdin: 'Loop', maxOutput: 1000 });
    expect(r.stopped).toBe('output');
    expect(r.exitCode).toBeNull();
    expect(r.stdout.length).toBeLessThanOrEqual(1000);
  });

  it('trap은 멈춤으로 돌려준다', () => {
    const r = runWasi(module, { stdin: 'Trap' });
    expect(r.stopped).toBe('trap');
    expect(r.trap).toBe('unreachable');
  });
});
