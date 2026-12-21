import { webcrypto } from 'crypto';
import { TextEncoder } from 'util';
import { enablePin, verifyPin, disablePin, getLockState, setLockDelay, isWeakPin, isValidPin } from './pinLock';

beforeAll(() => {
    Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
    global.TextEncoder = TextEncoder;
});
beforeEach(async () => { localStorage.clear(); jest.restoreAllMocks(); });

test('only 4 to 6 digit PINs are accepted, and easy ones are refused', async () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('1234567')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
    ['0000', '1111', '1234', '4321', '123456', '9876'].forEach((p) => expect(isWeakPin(p)).toBe(true));
    ['1357', '2580', '482915'].forEach((p) => expect(isWeakPin(p)).toBe(false));
    await expect(enablePin('1111')).rejects.toThrow(/too easy/);
    await expect(enablePin('12')).rejects.toThrow(/4 to 6/);
});

test('the PIN is never stored, only a salted hash', async () => {
    await enablePin('4829', 60);
    const raw = localStorage.getItem('pesamind_app_lock');
    expect(raw).not.toContain('4829');
    const stored = JSON.parse(raw);
    expect(stored.hash).toHaveLength(64);
    expect(stored.salt).toHaveLength(32);
    await enablePin('4829', 60);
    expect(JSON.parse(localStorage.getItem('pesamind_app_lock')).salt).not.toBe(stored.salt);
    expect(await getLockState()).toEqual({ enabled: true, timeoutSec: 60, length: 4 });
});

test('right PIN opens, wrong PIN does not', async () => {
    await enablePin('4829');
    expect((await verifyPin('4829')).ok).toBe(true);
    const wrong = await verifyPin('4820');
    expect(wrong.ok).toBe(false);
    expect(wrong.triesLeft).toBe(4);
});

test('five wrong PINs start a wait that grows, and even the right PIN is refused during it', async () => {
    await enablePin('4829');
    let now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    for (let i = 0; i < 4; i += 1) expect((await verifyPin('0001')).retryInMs).toBe(0);
    const fifth = await verifyPin('0001');
    expect(fifth.retryInMs).toBe(30000);
    expect((await verifyPin('4829')).ok).toBe(false);
    now += 31000;
    const sixth = await verifyPin('0001');
    expect(sixth.retryInMs).toBe(60000);
    now += 61000;
    expect((await verifyPin('4829')).ok).toBe(true);
    // a correct PIN resets the counter
    expect((await verifyPin('0001')).triesLeft).toBe(4);
});

test('lock delay can change and the lock can be removed', async () => {
    await enablePin('4829', 60);
    await setLockDelay(300);
    expect((await getLockState()).timeoutSec).toBe(300);
    await disablePin();
    expect((await getLockState()).enabled).toBe(false);
    expect((await verifyPin('anything')).ok).toBe(true);
});
