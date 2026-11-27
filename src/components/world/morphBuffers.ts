// Copies the active shape pair into the two arrays backing the aFrom/aTo
// attributes. Owns no arrays of its own and never reallocates.
export class MorphBuffers {
  readonly from: Float32Array
  readonly to: Float32Array
  private fromIdx = -1
  private toIdx = -1

  constructor(from: Float32Array, to: Float32Array) {
    this.from = from
    this.to = to
  }

  /** Returns true when the arrays changed and the GPU attributes need re-upload. */
  sync(fromIdx: number, toIdx: number, shapes: Float32Array[]): boolean {
    const max = shapes.length - 1
    if (max < 0) return false
    const f = fromIdx < 0 ? 0 : fromIdx > max ? max : fromIdx
    const t = toIdx < 0 ? 0 : toIdx > max ? max : toIdx
    if (f === this.fromIdx && t === this.toIdx) return false
    if (f !== this.fromIdx) this.from.set(shapes[f])
    if (t !== this.toIdx) this.to.set(shapes[t])
    this.fromIdx = f
    this.toIdx = t
    return true
  }
}
