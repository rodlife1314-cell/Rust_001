export type PrimitiveGroupId =
  | 'signed-int'
  | 'unsigned-int'
  | 'float'
  | 'logic-text'
  | 'composite'
  | 'reference-pointer';

export type RustTraitKey = 'Copy' | 'Sized' | 'Eq' | 'Ord' | 'PartialEq' | 'Send';

export interface RustPrimitiveAtom {
  readonly atomicNumber: number;
  readonly symbol: string;
  readonly name: string;
  readonly atomicRole: string;
  readonly group: PrimitiveGroupId;
  readonly groupLabel: string;
  readonly byteSizeLabel: string;
  readonly alignmentLabel: string;
  readonly traits: Record<RustTraitKey, boolean>;
  readonly machineRepresentation: string;
  readonly mathematicalModel: string;
  readonly constraints: string[];
  readonly permittedBonds: string[];
  readonly forbiddenOrTrap: string;
  readonly sampleSnippet: string;
  readonly inspectorKind: 'float64' | 'float32' | 'signed' | 'unsigned' | 'bool' | 'char' | 'str' | 'structural';
  readonly bitWidth?: number;
}

export const GROUP_META: Record<
  PrimitiveGroupId,
  { label: string; shortLabel: string; accentBorder: string; accentText: string; tileBg: string }
> = {
  'signed-int': {
    label: 'Group I · Signed Discrete Rings',
    shortLabel: 'Signed Int',
    accentBorder: 'border-slate-300',
    accentText: 'text-slate-800',
    tileBg: 'bg-slate-50',
  },
  'unsigned-int': {
    label: 'Group II · Unsigned Discrete Rings',
    shortLabel: 'Unsigned Int',
    accentBorder: 'border-cyan-200',
    accentText: 'text-cyan-900',
    tileBg: 'bg-cyan-50/60',
  },
  float: {
    label: 'Group III · Binary Floating Approximants',
    shortLabel: 'Float',
    accentBorder: 'border-blue-200',
    accentText: 'text-blue-900',
    tileBg: 'bg-blue-50/70',
  },
  'logic-text': {
    label: 'Group IV · Logic, Scalar Text & Unit',
    shortLabel: 'Logic & Text',
    accentBorder: 'border-emerald-200',
    accentText: 'text-emerald-900',
    tileBg: 'bg-emerald-50/60',
  },
  composite: {
    label: 'Group V · Arrays, Slices & Strings',
    shortLabel: 'Composite',
    accentBorder: 'border-amber-200',
    accentText: 'text-amber-900',
    tileBg: 'bg-amber-50/60',
  },
  'reference-pointer': {
    label: 'Group VI · References & Raw Pointers',
    shortLabel: 'Ref & Ptr',
    accentBorder: 'border-rose-200',
    accentText: 'text-rose-900',
    tileBg: 'bg-rose-50/60',
  },
};

export const RUST_PRIMITIVE_ATOMS: RustPrimitiveAtom[] = [
  {
    atomicNumber: 1,
    symbol: 'bool',
    name: 'Boolean Truth Atom',
    atomicRole: 'Binary truth predicate gating control flow and logic gates.',
    group: 'logic-text',
    groupLabel: 'Logic & Unit',
    byteSizeLabel: '1 B',
    alignmentLabel: '1 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '1 byte constrained strictly to bit patterns 0x00 (false) or 0x01 (true); any other bit pattern is Undefined Behavior.',
    mathematicalModel: 'Two-element Boolean algebra B = {false, true} with ¬, ∧, ∨, ⊕.',
    constraints: ['No implicit integer coercion (bool as i32 must be explicit)', 'Ordered with false < true'],
    permittedBonds: ['Logical &&, ||, !', 'Bitwise &, |, ^', 'Control-flow predicates (if / while)'],
    forbiddenOrTrap: 'Cannot be incremented or added directly (true + true is a compile error).',
    sampleSnippet: 'let valid: bool = (2.25_f64 * 4.0) == 9.0;',
    inspectorKind: 'bool',
  },
  {
    atomicNumber: 2,
    symbol: '()',
    name: 'Unit Zero-Sized Type',
    atomicRole: 'Zero-byte proof marker denoting completion without data.',
    group: 'logic-text',
    groupLabel: 'Logic & Unit',
    byteSizeLabel: '0 B (ZST)',
    alignmentLabel: '1 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Zero bytes in memory; compiles away completely at runtime while existing in the type system.',
    mathematicalModel: 'Terminal singleton / trivial group {e} with exactly one inhabitant.',
    constraints: ['Zero runtime storage', 'Default return type of side-effecting expressions'],
    permittedBonds: ['Result<(), E> success marker', 'Phantom/state proofs in generic containers'],
    forbiddenOrTrap: 'Carries zero information capacity (0 bits of entropy).',
    sampleSnippet: 'fn verify_invariant() -> Result<(), &\'static str> { Ok(()) }',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 3,
    symbol: 'char',
    name: 'Unicode Scalar Value',
    atomicRole: 'Fixed-width Unicode scalar atom for exact symbolic text.',
    group: 'logic-text',
    groupLabel: 'Logic & Text',
    byteSizeLabel: '4 B',
    alignmentLabel: '4 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Fixed 32-bit unsigned value restricted to valid Unicode Scalar Values (0x0000..=0xD7FF and 0xE000..=0x10FFFF).',
    mathematicalModel: 'Finite ordered subset of non-surrogate Unicode code points.',
    constraints: ['Always 4 bytes (UTF-32 code unit), unlike UTF-8 str elements', 'Excludes UTF-16 surrogates'],
    permittedBonds: ['char::from_u32(code)', 'c.encode_utf8(&mut buf)', 'Total ordering & hashing'],
    forbiddenOrTrap: 'A Rust char is NOT a 1-byte ASCII character; indexing a String by char offset is O(n).',
    sampleSnippet: "let omega: char = 'Ω'; // U+03A9 (4 bytes in RAM, 2 bytes in UTF-8)",
    inspectorKind: 'char',
  },
  {
    atomicNumber: 4,
    symbol: 'i8',
    name: '8-bit Signed Integer',
    atomicRole: 'Compact signed ring atom (Z / 2⁸Z) for small signed offsets.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: '1 B',
    alignmentLabel: '1 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: "8-bit two's complement integer spanning [-128, 127].",
    mathematicalModel: 'Finite ring Z / 2⁸Z with asymmetric negative minimum (-128 has no +128 inverse).',
    constraints: ['Panics on overflow in debug; wraps mod 256 in release', '-(i8::MIN) overflows'],
    permittedBonds: ['checked_add / wrapping_mul / saturating_sub', 'Exact equality & ordering'],
    forbiddenOrTrap: 'Negating -128 overflows the 8-bit signed range.',
    sampleSnippet: 'let delta: i8 = -128_i8.saturating_abs(); // 127',
    inspectorKind: 'signed',
    bitWidth: 8,
  },
  {
    atomicNumber: 5,
    symbol: 'i16',
    name: '16-bit Signed Integer',
    atomicRole: '16-bit signed discrete ring for fixed-point & signal samples.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: '2 B',
    alignmentLabel: '2 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: "16-bit two's complement integer spanning [-32,768, 32,767].",
    mathematicalModel: 'Finite commutative ring Z / 2¹⁶Z.',
    constraints: ['No implicit promotion to i32', 'Debug overflow checks'],
    permittedBonds: ['Audio/DSP sample frames', 'Fixed-point Q-format base storage'],
    forbiddenOrTrap: 'Multiplying two 16-bit values frequently exceeds i16::MAX; widen to i32 first.',
    sampleSnippet: 'let q8: i16 = (9_i16 << 8) / 4; // 2.25 in Q8.8 fixed-point = 576',
    inspectorKind: 'signed',
    bitWidth: 16,
  },
  {
    atomicNumber: 6,
    symbol: 'i32',
    name: '32-bit Signed Integer',
    atomicRole: 'Canonical discrete integer unit for exact whole-number arithmetic.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: '4 B',
    alignmentLabel: '4 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: "32-bit two's complement integer spanning [-2,147,483,648, 2,147,483,647].",
    mathematicalModel: 'Finite commutative ring Z / 2³²Z.',
    constraints: ['Default integer literal inference type', 'Cannot index slices (requires usize)'],
    permittedBonds: ['checked_* / overflowing_* / wrapping_*', 'Widening to i64 via From<i32>'],
    forbiddenOrTrap: 'i32 + u32 or i32 + f64 is forbidden without explicit conversion.',
    sampleSnippet: 'let a: i32 = 9; let b: i32 = 4; // a / b == 2 (truncating integer division)',
    inspectorKind: 'signed',
    bitWidth: 32,
  },
  {
    atomicNumber: 7,
    symbol: 'i64',
    name: '64-bit Signed Integer',
    atomicRole: 'Wide signed ring unit for exact integer & rational terms.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: '8 B',
    alignmentLabel: '8 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: "64-bit two's complement integer spanning [-2⁶³, 2⁶³ - 1].",
    mathematicalModel: 'Finite commutative ring Z / 2⁶⁴Z.',
    constraints: ['Exact up to ±9.22 × 10¹⁸ (10 bits wider precision than f64 integers)'],
    permittedBonds: ['Exact rational numerator/denominator', 'Nanosecond timestamps & counters'],
    forbiddenOrTrap: 'Casting i64 as f64 silently rounds integers above 2⁵³.',
    sampleSnippet: 'let exact_int: i64 = (1_i64 << 53) + 1; // distinct in i64, collapses in f64',
    inspectorKind: 'signed',
    bitWidth: 64,
  },
  {
    atomicNumber: 8,
    symbol: 'i128',
    name: '128-bit Signed Integer',
    atomicRole: 'Double-word signed ring for overflow-safe intermediate products.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: '16 B',
    alignmentLabel: '16 B (target-dep)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: "128-bit two's complement integer spanning [-2¹²⁷, 2¹²⁷ - 1].",
    mathematicalModel: 'Finite commutative ring Z / 2¹²⁸Z.',
    constraints: ['Emulated via two 64-bit registers on 64-bit CPUs', 'Higher division latency'],
    permittedBonds: ['Intermediate exact products for i64 × i64 fixed-point / rational math'],
    forbiddenOrTrap: 'Still finite; iterated matrix powers of non-unit rationals will eventually overflow.',
    sampleSnippet: 'let wide: i128 = (i64::MAX as i128) * (i64::MAX as i128);',
    inspectorKind: 'signed',
    bitWidth: 128,
  },
  {
    atomicNumber: 9,
    symbol: 'isize',
    name: 'Pointer-Sized Signed Int',
    atomicRole: 'Target-width signed offset unit for memory stride arithmetic.',
    group: 'signed-int',
    groupLabel: 'Signed Discrete Ring',
    byteSizeLabel: 'ptr (4/8 B)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Target-pointer-width signed integer (32-bit on wasm32, 64-bit on x86_64/arm64).',
    mathematicalModel: 'Signed address offset ring Z / 2^W Z.',
    constraints: ['Size varies by compilation target', 'Used for pointer offset arithmetic'],
    permittedBonds: ['ptr.offset(delta: isize)', 'Signed differences between indices'],
    forbiddenOrTrap: 'Never assume isize == i64 in portable serialization formats.',
    sampleSnippet: 'let stride: isize = -4;',
    inspectorKind: 'signed',
    bitWidth: 64,
  },
  {
    atomicNumber: 10,
    symbol: 'u8',
    name: '8-bit Unsigned Byte',
    atomicRole: 'Fundamental byte unit representing raw octets and bitmasks.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: '1 B',
    alignmentLabel: '1 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '8-bit unsigned integer spanning [0, 255]; Rust’s canonical raw byte atom.',
    mathematicalModel: 'Finite ring Z / 2⁸Z (unsigned residue class).',
    constraints: ['0_u8 - 1 underflows (panics in debug, wraps to 255 in release)'],
    permittedBonds: ['&[u8] byte buffers', 'Bitmasks, UTF-8 octets, cryptographic blocks'],
    forbiddenOrTrap: 'Unsigned subtraction underflow is a classic source of off-by-one bugs.',
    sampleSnippet: 'let byte: u8 = 0xFF; let wrapped = byte.wrapping_add(1); // 0',
    inspectorKind: 'unsigned',
    bitWidth: 8,
  },
  {
    atomicNumber: 11,
    symbol: 'u16',
    name: '16-bit Unsigned Integer',
    atomicRole: 'Unsigned 16-bit counter & compact dimension scalar.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: '2 B',
    alignmentLabel: '2 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '16-bit unsigned integer spanning [0, 65,535].',
    mathematicalModel: 'Finite ring Z / 2¹⁶Z.',
    constraints: ['Explicit widening required for arithmetic with u32/usize'],
    permittedBonds: ['Network ports, UTF-16 code units, small matrix dimensions'],
    forbiddenOrTrap: 'Cannot index [T] directly without `as usize`.',
    sampleSnippet: 'let port: u16 = 3000;',
    inspectorKind: 'unsigned',
    bitWidth: 16,
  },
  {
    atomicNumber: 12,
    symbol: 'u32',
    name: '32-bit Unsigned Integer',
    atomicRole: 'Bit-manipulation & deterministic PRNG state word.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: '4 B',
    alignmentLabel: '4 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '32-bit unsigned integer spanning [0, 4,294,967,295].',
    mathematicalModel: 'Finite ring Z / 2³²Z.',
    constraints: ['Natural word for 32-bit PRNG state (e.g., Mulberry32, FNV-1a)'],
    permittedBonds: ['Bitwise rotations rotate_left/right', 'Exact u32 -> f64 conversion'],
    forbiddenOrTrap: 'Converting u32 -> i32 via `as` silently flips values >= 2³¹ negative.',
    sampleSnippet: 'let seed_hash: u32 = 0x811c_9dc5;',
    inspectorKind: 'unsigned',
    bitWidth: 32,
  },
  {
    atomicNumber: 13,
    symbol: 'u64',
    name: '64-bit Unsigned Integer',
    atomicRole: 'High-range scalar counter & IEEE-754 raw bit carrier.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: '8 B',
    alignmentLabel: '8 B',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '64-bit unsigned integer spanning [0, 2⁶⁴ - 1].',
    mathematicalModel: 'Finite ring Z / 2⁶⁴Z.',
    constraints: ['Exact IEEE-754 bit-container via f64::to_bits() / f64::from_bits()'],
    permittedBonds: ['Exact scalar operation counters', 'Raw IEEE-754 bit inspection'],
    forbiddenOrTrap: 'Still subject to modular wrap on 2⁶⁴ overflow.',
    sampleSnippet: 'let bits: u64 = 2.25_f64.to_bits(); // 0x4002_0000_0000_0000',
    inspectorKind: 'unsigned',
    bitWidth: 64,
  },
  {
    atomicNumber: 14,
    symbol: 'u128',
    name: '128-bit Unsigned Integer',
    atomicRole: 'Extended unsigned ring for high-exponent operation bounds.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: '16 B',
    alignmentLabel: '16 B (target-dep)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: '128-bit unsigned integer spanning [0, 2¹²⁸ - 1].',
    mathematicalModel: 'Finite ring Z / 2¹²⁸Z.',
    constraints: ['Double-word register representation on 64-bit targets'],
    permittedBonds: ['UUIDs, high-range combinatorics, nanosecond durations'],
    forbiddenOrTrap: 'Does not implement From<usize> in reverse without TryFrom.',
    sampleSnippet: 'let ops_bound: u128 = 4096_u128.pow(3);',
    inspectorKind: 'unsigned',
    bitWidth: 128,
  },
  {
    atomicNumber: 15,
    symbol: 'usize',
    name: 'Pointer-Sized Index Atom',
    atomicRole: 'Canonical memory-index & matrix dimension coordinate.',
    group: 'unsigned-int',
    groupLabel: 'Unsigned Discrete Ring',
    byteSizeLabel: 'ptr (4/8 B)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Unsigned integer matching the address space width of the target machine.',
    mathematicalModel: 'Bounded memory address / cardinality index N < 2^W.',
    constraints: ['The ONLY integer type accepted by slice/array indexing [idx]', 'Width depends on target'],
    permittedBonds: ['Matrix dimension n: usize', 'Row-major offset i * n + j'],
    forbiddenOrTrap: 'Computing i * n without checked_mul can panic or wrap on huge dimensions.',
    sampleSnippet: 'let idx: usize = row * n + col;',
    inspectorKind: 'unsigned',
    bitWidth: 64,
  },
  {
    atomicNumber: 16,
    symbol: 'f32',
    name: '32-bit Binary Float',
    atomicRole: 'Single-precision binary32 approximant for high-throughput lanes.',
    group: 'float',
    groupLabel: 'Binary Floating Approximant',
    byteSizeLabel: '4 B',
    alignmentLabel: '4 B',
    traits: { Copy: true, Sized: true, Eq: false, Ord: false, PartialEq: true, Send: true },
    machineRepresentation: 'IEEE-754 binary32: 1 sign bit, 8 exponent bits (bias 127), 23 explicit mantissa bits (~7 decimal digits).',
    mathematicalModel: 'Finite subset of dyadic rationals k · 2^e ∪ {±0, ±∞, NaN}. NOT a mathematical field.',
    constraints: ['No Eq or Ord (NaN != NaN)', 'Non-associative addition: (a + b) + c != a + (b + c)'],
    permittedBonds: ['SIMD / GPU vector lanes', 'total_cmp() for deterministic IEEE total ordering'],
    forbiddenOrTrap: 'Cannot be a HashMap key directly; 0.1_f32 is inexact whereas 2.25_f32 is exact.',
    sampleSnippet: 'let x: f32 = 2.25; // 0x4010_0000 (exact dyadic: 9 / 4)',
    inspectorKind: 'float32',
    bitWidth: 32,
  },
  {
    atomicNumber: 17,
    symbol: 'f64',
    name: '64-bit Binary Float',
    atomicRole: 'Double-precision IEEE-754 approximant for numerical computation.',
    group: 'float',
    groupLabel: 'Binary Floating Approximant',
    byteSizeLabel: '8 B',
    alignmentLabel: '8 B',
    traits: { Copy: true, Sized: true, Eq: false, Ord: false, PartialEq: true, Send: true },
    machineRepresentation: 'IEEE-754 binary64: 1 sign bit, 11 exponent bits (bias 1023), 52 explicit mantissa bits (~15–17 decimal digits).',
    mathematicalModel: 'Finite subset of dyadic rationals k · 2^e ∪ {±0, ±∞, NaN}. Violates field associativity & distributivity.',
    constraints: ['No Eq or Ord', 'Exact integer representation holds only up to 2⁵³ (9,007,199,254,740,992)'],
    permittedBonds: ['Numerical linear algebra', 'f64::mul_add (fused multiply-add)', 'to_bits() inspection'],
    forbiddenOrTrap: '2.25_f64 + 1e16_f64 - 1e16_f64 evaluates to 0.0 due to mantissa absorption!',
    sampleSnippet: 'let absorbed = (2.25_f64 + 1e16) - 1e16; // 0.0, not 2.25',
    inspectorKind: 'float64',
    bitWidth: 64,
  },
  {
    atomicNumber: 18,
    symbol: '[T; N]',
    name: 'Fixed-Size Array',
    atomicRole: 'Compile-time N-dimensional stack vector/block container.',
    group: 'composite',
    groupLabel: 'Composite Spatial Structure',
    byteSizeLabel: 'N × size(T)',
    alignmentLabel: 'align(T)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Contiguous inline stack/struct block of N elements of T with zero heap allocation or length header.',
    mathematicalModel: 'Compile-time coordinate space T^N (dimension N encoded statically in type).',
    constraints: ['N must be a compile-time constant (const N: usize)', 'Copy only if T: Copy'],
    permittedBonds: ['Matrix<T, const R: usize, const C: usize>', 'Zero-cost coercion to &[T]'],
    forbiddenOrTrap: 'Large arrays (e.g., [f64; 1_000_000]) risk overflowing the thread stack.',
    sampleSnippet: 'let row: [f64; 3] = [2.25, 0.0, -1.5];',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 19,
    symbol: '[T]',
    name: 'Dynamically Sized Slice',
    atomicRole: 'Contiguous unsized memory view enabling runtime vector ops.',
    group: 'composite',
    groupLabel: 'Composite Spatial Structure',
    byteSizeLabel: 'DST (unsized)',
    alignmentLabel: 'align(T)',
    traits: { Copy: false, Sized: false, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Unsized contiguous sequence; always accessed behind a fat pointer (&[T] or Box<[T]>) storing (ptr, len).',
    mathematicalModel: 'Variable-dimension finite tuple T^k where k is known at runtime.',
    constraints: ['!Sized: cannot sit bare on the stack or as a direct function argument by value'],
    permittedBonds: ['&[T] shared view', '&mut [T] exclusive mutable view', 'chunks_exact()'],
    forbiddenOrTrap: 'Out-of-bounds indexing panics safely at runtime instead of reading corrupt memory.',
    sampleSnippet: 'fn dot(a: &[f64], b: &[f64]) -> f64 { a.iter().zip(b).map(|(x, y)| x * y).sum() }',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 20,
    symbol: 'str',
    name: 'UTF-8 String Slice (DST)',
    atomicRole: 'Guaranteed-valid UTF-8 sequence slice for symbolic labels.',
    group: 'composite',
    groupLabel: 'Composite Spatial Structure',
    byteSizeLabel: 'DST (unsized)',
    alignmentLabel: '1 B',
    traits: { Copy: false, Sized: false, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Unsized UTF-8 byte sequence guaranteed valid UTF-8 at all times; accessed via &str fat pointer (ptr, byte_len).',
    mathematicalModel: 'Valid string monoid over UTF-8 encoded Unicode scalar sequences.',
    constraints: ['!Sized', 'Invariant: bytes must always form valid UTF-8', 'No O(1) character indexing'],
    permittedBonds: ['s.as_bytes() -> &[u8]', 's.chars() iterator', '&\'static str literals'],
    forbiddenOrTrap: 'Slicing &s[0..1] on a multi-byte scalar like "Ω" panics at runtime.',
    sampleSnippet: 'let tag: &str = "Ω-001"; // 6 UTF-8 bytes (Ω = 2 bytes, -001 = 4 bytes)',
    inspectorKind: 'str',
  },
  {
    atomicNumber: 21,
    symbol: '&T',
    name: 'Shared Reference',
    atomicRole: 'Aliasable read-only borrow enforcing lifetime safety.',
    group: 'reference-pointer',
    groupLabel: 'Ownership & Pointers',
    byteSizeLabel: 'ptr (1 or 2 words)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Non-null, aligned pointer guaranteed valid for lifetime \'a; 1 word for Sized T, 2 words for DST.',
    mathematicalModel: 'Immutable observational borrow (read-only projection without transfer of ownership).',
    constraints: ['Aliasing allowed (many &T simultaneously)', 'Cannot coexist with &mut T to same data'],
    permittedBonds: ['Parallel read-only matrix traversal', 'Copyable handle without cloning buffer'],
    forbiddenOrTrap: 'Cannot outlive the owner of T (enforced statically by the borrow checker).',
    sampleSnippet: 'fn norm_sq(v: &[f64]) -> f64 { v.iter().map(|x| x * x).sum() }',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 22,
    symbol: '&mut T',
    name: 'Exclusive Mutable Reference',
    atomicRole: 'Unique linear write handle eliminating data races at compile time.',
    group: 'reference-pointer',
    groupLabel: 'Ownership & Pointers',
    byteSizeLabel: 'ptr (1 or 2 words)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: false, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: true },
    machineRepresentation: 'Non-null, aligned, strictly unique pointer for lifetime \'a (noalias guarantee to optimizer).',
    mathematicalModel: 'Linear / affine exclusive state-transition capability.',
    constraints: ['!Copy (moved or reborrowed so exclusivity is never duplicated)', 'Zero concurrent aliases'],
    permittedBonds: ['In-place matrix updates', 'split_at_mut() disjoint quadrant partitioning'],
    forbiddenOrTrap: 'Holding two &mut references to overlapping sub-slices fails at compile time.',
    sampleSnippet: 'let (top, bot) = data.split_at_mut(half * n);',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 23,
    symbol: '*const T',
    name: 'Immutable Raw Pointer',
    atomicRole: 'Unchecked read address escaping lifetime & alignment guarantees.',
    group: 'reference-pointer',
    groupLabel: 'Ownership & Pointers',
    byteSizeLabel: 'ptr (1 or 2 words)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: false },
    machineRepresentation: 'Unchecked machine address; may be null, dangling, or unaligned.',
    mathematicalModel: 'Untracked memory address label without lifetime or validity proof.',
    constraints: ['!Send / !Sync by default', 'Safe to construct, requires `unsafe` block to dereference'],
    permittedBonds: ['FFI boundaries', 'Custom SIMD/aligned memory inspection inside unsafe'],
    forbiddenOrTrap: 'Dereferencing a dangling or misaligned *const T is immediate Undefined Behavior.',
    sampleSnippet: 'let p: *const f64 = &2.25_f64;',
    inspectorKind: 'structural',
  },
  {
    atomicNumber: 24,
    symbol: '*mut T',
    name: 'Mutable Raw Pointer',
    atomicRole: 'Unchecked write address for FFI & manual allocator primitives.',
    group: 'reference-pointer',
    groupLabel: 'Ownership & Pointers',
    byteSizeLabel: 'ptr (1 or 2 words)',
    alignmentLabel: 'ptr (4/8 B)',
    traits: { Copy: true, Sized: true, Eq: true, Ord: true, PartialEq: true, Send: false },
    machineRepresentation: 'Unchecked mutable machine address; bypasses aliasing and lifetime proofs.',
    mathematicalModel: 'Unrestricted raw memory write capability.',
    constraints: ['!Send / !Sync by default', 'Requires `unsafe` to read or write', 'No aliasing protection'],
    permittedBonds: ['Custom allocators', 'Low-level C FFI mutable buffers'],
    forbiddenOrTrap: 'Creating overlapping &mut references from *mut T violates Rust aliasing invariants.',
    sampleSnippet: 'let mut x = 2.25_f64; let p: *mut f64 = &mut x;',
    inspectorKind: 'structural',
  },
];

export interface CompositionCheckResult {
  readonly permitted: boolean;
  readonly verdictLabel: string;
  readonly explanation: string;
  readonly codeExample: string;
}

export function evaluatePrimitiveBond(
  leftSymbol: string,
  operator: 'add' | 'mul' | 'eq' | 'borrow' | 'coerce',
  rightSymbol: string
): CompositionCheckResult {
  const left = RUST_PRIMITIVE_ATOMS.find((a) => a.symbol === leftSymbol);
  const right = RUST_PRIMITIVE_ATOMS.find((a) => a.symbol === rightSymbol);
  if (!left || !right) {
    return {
      permitted: false,
      verdictLabel: 'Invalid Selection',
      explanation: 'Select two valid primitives.',
      codeExample: '',
    };
  }

  if (operator === 'borrow') {
    if (right.symbol === '&T' || right.symbol === '&mut T') {
      return {
        permitted: true,
        verdictLabel: 'Permitted Borrow Construction',
        explanation: `Taking ${right.symbol} of ${left.symbol} creates a lifetime-checked ${
          right.symbol === '&mut T' ? 'exclusive mutable' : 'shared read-only'
        } reference without moving ownership.`,
        codeExample:
          right.symbol === '&mut T'
            ? `let mut v: ${left.symbol} = ...; let r: &mut ${left.symbol} = &mut v;`
            : `let v: ${left.symbol} = ...; let r: &${left.symbol} = &v;`,
      };
    }
    return {
      permitted: true,
      verdictLabel: 'Shared Reference Formed',
      explanation: `Any Rust value of type ${left.symbol} can be borrowed as &${left.symbol}, subject to aliasing XOR mutability rules.`,
      codeExample: `let r: &${left.symbol} = &val;`,
    };
  }

  if (operator === 'coerce') {
    if (left.symbol === right.symbol) {
      return {
        permitted: true,
        verdictLabel: 'Identity Type',
        explanation: `${left.symbol} already equals ${right.symbol}; zero-cost identity.`,
        codeExample: `let y: ${right.symbol} = x;`,
      };
    }
    const isNumericPair =
      (left.group === 'signed-int' || left.group === 'unsigned-int' || left.group === 'float') &&
      (right.group === 'signed-int' || right.group === 'unsigned-int' || right.group === 'float');

    if (isNumericPair) {
      return {
        permitted: false,
        verdictLabel: 'Implicit Coercion Forbidden (Explicit `as` / `From` Required)',
        explanation: `Rust forbids implicit conversion between ${left.symbol} and ${right.symbol}. Lossless widening uses From/Into; potentially lossy narrowing/float casts require explicit \`as\`.`,
        codeExample: `let y: ${right.symbol} = x as ${right.symbol}; // explicit cast required`,
      };
    }
    if (left.symbol === '[T; N]' && right.symbol === '[T]') {
      return {
        permitted: true,
        verdictLabel: 'Unsizing Coercion (&[T; N] → &[T])',
        explanation: 'A reference to a fixed-size array &[T; N] automatically unsizes into a slice fat pointer &[T].',
        codeExample: 'let arr: [f64; 4] = [2.25; 4]; let slice: &[f64] = &arr;',
      };
    }
    return {
      permitted: false,
      verdictLabel: 'Incompatible Types',
      explanation: `No implicit or \`as\` cast exists directly from ${left.symbol} to ${right.symbol}.`,
      codeExample: `// Compile error: mismatched types (${left.symbol} vs ${right.symbol})`,
    };
  }

  if (operator === 'eq') {
    if (left.symbol !== right.symbol) {
      return {
        permitted: false,
        verdictLabel: 'Compile Error: Type Mismatch',
        explanation: `PartialEq between distinct primitives ${left.symbol} and ${right.symbol} is not implemented.`,
        codeExample: `// Compile error: cannot compare ${left.symbol} with ${right.symbol}`,
      };
    }
    if (left.group === 'float') {
      return {
        permitted: true,
        verdictLabel: 'PartialEq Only (Not Eq — NaN != NaN)',
        explanation: `${left.symbol} implements PartialEq but NOT Eq: reflexive equality breaks on NaN, and -0.0 == +0.0 is true despite differing sign bits.`,
        codeExample: `let same = (2.25_${left.symbol} == 2.25_${left.symbol}); // true, but NaN == NaN is false`,
      };
    }
    if (left.symbol === '*const T' || left.symbol === '*mut T') {
      return {
        permitted: true,
        verdictLabel: 'Address Equality Only',
        explanation: `Comparing raw pointers compares memory addresses, not pointed-to mathematical values.`,
        codeExample: `let same_addr = ptr_a == ptr_b;`,
      };
    }
    return {
      permitted: true,
      verdictLabel: 'Full Equivalence Relation (Eq)',
      explanation: `${left.symbol} satisfies reflexivity, symmetry, and transitivity (Eq) and can be used as a HashMap key or sorted via Ord.`,
      codeExample: `assert_eq!(a, b);`,
    };
  }

  // add or mul
  const opSym = operator === 'add' ? '+' : '*';
  const isArithmeticLeft =
    left.group === 'signed-int' || left.group === 'unsigned-int' || left.group === 'float';
  const isArithmeticRight =
    right.group === 'signed-int' || right.group === 'unsigned-int' || right.group === 'float';

  if (!isArithmeticLeft || !isArithmeticRight) {
    return {
      permitted: false,
      verdictLabel: 'Compile Error: Trait Not Implemented',
      explanation: `Arithmetic operator \`${opSym}\` is not implemented on non-numeric primitives (${left.symbol} ${opSym} ${right.symbol}).`,
      codeExample: `// Compile error: cannot ${operator === 'add' ? 'add' : 'multiply'} ${left.symbol} and ${right.symbol}`,
    };
  }

  if (left.symbol !== right.symbol) {
    return {
      permitted: false,
      verdictLabel: 'Compile Error: Heterogeneous Arithmetic Forbidden',
      explanation: `Rust enforces strict homogeneous bonding: ${left.symbol} ${opSym} ${right.symbol} will not compile without an explicit conversion.`,
      codeExample: `// Compile error: no implementation for \`${left.symbol} ${opSym} ${right.symbol}\``,
    };
  }

  if (left.group === 'float') {
    return {
      permitted: true,
      verdictLabel: 'IEEE-754 Floating Operation (Non-Associative)',
      explanation: `${left.symbol} ${opSym} ${right.symbol} executes IEEE-754 hardware rounding. Exact for dyadic 2.25, but rounded for non-dyadic inputs and non-associative across extreme scales.`,
      codeExample: `let c: ${left.symbol} = a ${opSym} b;`,
    };
  }

  return {
    permitted: true,
    verdictLabel: `Modular Ring Operation (${left.symbol})`,
    explanation: `${left.symbol} ${opSym} ${right.symbol} computes in Z / 2^k Z: panics on overflow in debug builds and wraps silently in release builds unless checked_* is used.`,
    codeExample: `let c = a.${operator === 'add' ? 'checked_add' : 'checked_mul'}(b);`,
  };
}

export interface DecodedMachineBits {
  readonly hex: string;
  readonly binaryGrouped: string;
  readonly details: { label: string; value: string }[];
  readonly note: string;
}

export function inspectMachineValue(
  atom: RustPrimitiveAtom,
  rawInput: string
): DecodedMachineBits {
  if (atom.inspectorKind === 'float64') {
    const parsed = rawInput.trim().toLowerCase() === 'nan'
      ? Number.NaN
      : Number(rawInput);
    const val = Number.isNaN(parsed) && rawInput.trim().toLowerCase() !== 'nan' ? 2.25 : parsed;
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setFloat64(0, val, false);
    const bits = view.getBigUint64(0, false);
    const bin = bits.toString(2).padStart(64, '0');
    const sign = bin[0];
    const expBits = bin.slice(1, 12);
    const mantissaBits = bin.slice(12);
    const expVal = parseInt(expBits, 2);
    const unbiased = expVal === 0 ? -1022 : expVal - 1023;
    const hex = '0x' + bits.toString(16).toUpperCase().padStart(16, '0');
    const roundTrip = val.toPrecision(17);

    return {
      hex,
      binaryGrouped: `${sign} | ${expBits} | ${mantissaBits.slice(0, 16)}...`,
      details: [
        { label: 'IEEE-754 Stored Value', value: Object.is(val, -0) ? '-0.0' : String(roundTrip) },
        { label: 'Sign Bit', value: sign === '0' ? '0 (+)' : '1 (-)' },
        { label: 'Biased Exponent (11b)', value: `${expBits} (${expVal}, 2^${unbiased})` },
        { label: 'Mantissa Leading 20b', value: mantissaBits.slice(0, 20) },
      ],
      note:
        val === 2.25
          ? '2.25 = 9/4 = 2¹ + 2⁻² is dyadic: mantissa terminates cleanly at bit 2 with zero rounding error.'
          : Number.isNaN(val)
          ? 'NaN payload: all 11 exponent bits are 1 and mantissa != 0; NaN != NaN.'
          : 'Compare stored 17-digit IEEE-754 decimal against your input to inspect dyadic approximation error.',
    };
  }

  if (atom.inspectorKind === 'float32') {
    const parsed = rawInput.trim().toLowerCase() === 'nan'
      ? Number.NaN
      : Number(rawInput);
    const val = Number.isNaN(parsed) && rawInput.trim().toLowerCase() !== 'nan' ? 2.25 : parsed;
    const buf = new ArrayBuffer(4);
    const view = new DataView(buf);
    view.setFloat32(0, val, false);
    const f32Val = view.getFloat32(0, false);
    const bits = view.getUint32(0, false);
    const bin = bits.toString(2).padStart(32, '0');
    const sign = bin[0];
    const expBits = bin.slice(1, 9);
    const mantissaBits = bin.slice(9);
    const expVal = parseInt(expBits, 2);
    const unbiased = expVal === 0 ? -126 : expVal - 127;
    const hex = '0x' + bits.toString(16).toUpperCase().padStart(8, '0');

    return {
      hex,
      binaryGrouped: `${sign} | ${expBits} | ${mantissaBits}`,
      details: [
        { label: 'IEEE-754 binary32 Value', value: Object.is(f32Val, -0) ? '-0.0' : String(f32Val) },
        { label: 'Sign Bit', value: sign === '0' ? '0 (+)' : '1 (-)' },
        { label: 'Biased Exponent (8b)', value: `${expBits} (${expVal}, 2^${unbiased})` },
        { label: 'Mantissa (23b)', value: mantissaBits },
      ],
      note:
        f32Val === 2.25
          ? '2.25 is exact in binary32 (0x40100000).'
          : 'binary32 rounds after 24 total bits of significand precision (~7 decimal digits).',
    };
  }

  if (atom.inspectorKind === 'signed' || atom.inspectorKind === 'unsigned') {
    const width = Math.min(atom.bitWidth ?? 32, 64);
    const isSigned = atom.inspectorKind === 'signed';
    let parsed: bigint;
    try {
      const cleaned = rawInput.trim().split('.')[0] || '0';
      parsed = BigInt(cleaned);
    } catch {
      parsed = BigInt(42);
    }
    const zeroBig = BigInt(0);
    const oneBig = BigInt(1);
    const modulus = oneBig << BigInt(width);
    const mask = modulus - oneBig;
    const rawBits = parsed & mask;
    const wrappedVal = isSigned && (rawBits & (oneBig << BigInt(width - 1))) !== zeroBig
      ? rawBits - modulus
      : rawBits;
    const minVal = isSigned ? -(oneBig << BigInt(width - 1)) : zeroBig;
    const maxVal = isSigned ? (oneBig << BigInt(width - 1)) - oneBig : modulus - oneBig;
    const overflowed = parsed < minVal || parsed > maxVal;

    return {
      hex: '0x' + rawBits.toString(16).toUpperCase().padStart(Math.ceil(width / 4), '0'),
      binaryGrouped: rawBits.toString(2).padStart(width, '0').replace(/(.{8})/g, '$1 ').trim(),
      details: [
        { label: 'Ring Modulus', value: `Z / 2^${width}Z` },
        { label: 'Representable Range', value: `[${minVal.toString()}, ${maxVal.toString()}]` },
        { label: 'Wrapped Machine Value', value: wrappedVal.toString() },
        { label: 'Overflow Status', value: overflowed ? 'OUT OF RANGE (would panic/wrap)' : 'Within bounds' },
      ],
      note: overflowed
        ? `Input ${parsed.toString()} exceeds ${atom.symbol} bounds; debug builds panic while release builds wrap modulo 2^${width}.`
        : `${parsed.toString()} fits cleanly inside ${width}-bit ${isSigned ? "two's complement" : 'unsigned'} representation.`,
    };
  }

  if (atom.inspectorKind === 'char') {
    const firstChar = Array.from(rawInput || 'Ω')[0] ?? 'Ω';
    const cp = firstChar.codePointAt(0) ?? 0x03a9;
    const utf8 = Array.from(new TextEncoder().encode(firstChar))
      .map((b) => '0x' + b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ');
    return {
      hex: '0x' + cp.toString(16).toUpperCase().padStart(8, '0'),
      binaryGrouped: cp.toString(2).padStart(32, '0').replace(/(.{8})/g, '$1 ').trim(),
      details: [
        { label: 'Scalar Character', value: `'${firstChar}'` },
        { label: 'Unicode Code Point', value: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}` },
        { label: 'In-Memory char Size', value: '4 bytes (UTF-32 scalar)' },
        { label: 'UTF-8 Encoded Bytes', value: utf8 },
      ],
      note: 'A single Rust char always occupies 4 bytes in memory, whereas UTF-8 encoding in &str takes 1 to 4 bytes.',
    };
  }

  if (atom.inspectorKind === 'str') {
    const sample = rawInput || 'Ω-001';
    const bytes = Array.from(new TextEncoder().encode(sample));
    const scalarCount = Array.from(sample).length;
    return {
      hex: bytes
        .slice(0, 12)
        .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
        .join(' '),
      binaryGrouped: `${bytes.length} UTF-8 bytes (${scalarCount} Unicode scalars)`,
      details: [
        { label: 'Fat Pointer (&str)', value: `(ptr, byte_len = ${bytes.length})` },
        { label: 'Byte Length (.len())', value: `${bytes.length} bytes` },
        { label: 'Scalar Count (.chars().count())', value: `${scalarCount} scalars` },
        {
          label: 'Leading Hex Octets',
          value: bytes
            .slice(0, 8)
            .map((b) => '0x' + b.toString(16).toUpperCase().padStart(2, '0'))
            .join(' '),
        },
      ],
      note: '&str.len() returns byte length, not character count. Multi-byte scalars like Ω occupy 2 UTF-8 bytes.',
    };
  }

  if (atom.inspectorKind === 'bool') {
    const isTrue = rawInput.trim().toLowerCase() !== 'false' && rawInput.trim() !== '0';
    return {
      hex: isTrue ? '0x01' : '0x00',
      binaryGrouped: isTrue ? '00000001' : '00000000',
      details: [
        { label: 'Boolean State', value: isTrue ? 'true' : 'false' },
        { label: 'Byte Encoding', value: isTrue ? '0x01' : '0x00' },
        { label: 'Valid Bit Patterns', value: 'Strictly {0x00, 0x01}' },
      ],
      note: 'Any byte value other than 0x00 or 0x01 inside a Rust bool triggers immediate Undefined Behavior.',
    };
  }

  return {
    hex: atom.byteSizeLabel,
    binaryGrouped: `Alignment: ${atom.alignmentLabel}`,
    details: [
      { label: 'Size Class', value: atom.traits.Sized ? 'Sized (compile-time known)' : '!Sized (DST / fat pointer)' },
      { label: 'Copy Semantics', value: atom.traits.Copy ? 'Copy (bitwise duplicate)' : 'Move / Non-Copy' },
      { label: 'Equality Trait', value: atom.traits.Eq ? 'Eq + PartialEq' : 'PartialEq only' },
    ],
    note: atom.machineRepresentation,
  };
}
