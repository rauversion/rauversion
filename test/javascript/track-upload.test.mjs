import assert from "node:assert/strict"
import { test } from "node:test"
import { maxSize, megabyte, selectMedia, titleFromFile, uploadBatch } from "../../app/javascript/components/tracks/upload/batch.js"

test("file selection applies the category limit and accepts both video and audio", () => {
  const audio = { type: "audio/wav", size: 400 * megabyte }
  const video = { type: "video/mp4", size: 700 * megabyte }
  const selection = [audio, video, { type: "image/jpeg", size: 40 }]
  for (const category of ["music", "podcast"]) {
    assert.deepEqual(selectMedia(selection, maxSize(category)), { valid: [audio], invalidType: true, oversized: true })
  }
  assert.deepEqual(selectMedia(selection, maxSize("dj_set")), { valid: [audio, video], invalidType: true, oversized: false })
  assert.equal(titleFromFile({ name: "Set 02.03.wav" }), "Set 02.03")
})

test("two files with the same name have independent progress and retry only missing uploads", async () => {
  const files = [{ id: 0, file: { name: "track.wav" } }, { id: 1, file: { name: "track.wav" } }]
  const update = (id, patch) => Object.assign(files[id], patch)
  let attempts = 0
  const transfer = async (file, progress) => {
    attempts++
    progress(50)
    if (attempts === 2) throw new Error("Interrupted")
    return "blob-" + attempts
  }

  assert.equal(await uploadBatch(files, transfer, update), false)
  assert.equal(files[0].progress, 100)
  assert.equal(files[1].progress, 0)
  assert.equal(files[1].error, true)
  assert.equal(await uploadBatch(files, transfer, update), true)
  assert.equal(attempts, 3)
  assert.equal(files[1].error, false)
  assert.deepEqual(files.map(file => file.blobId), ["blob-1", "blob-3"])
})
