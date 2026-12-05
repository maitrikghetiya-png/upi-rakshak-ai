import { createWorker } from 'tesseract.js'
import { validateImageFile } from '@/lib/fileValidation'

export async function extractTextFromScreenshot(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  validateImageFile(file)

  const objectUrl = URL.createObjectURL(file)
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100))
      }
    },
  })

  try {
    const {
      data: { text },
    } = await worker.recognize(objectUrl)
    const cleaned = text.trim()
    if (!cleaned) {
      throw new Error(
        'No readable text was detected in this screenshot. Try cropping closer to the message.',
      )
    }
    return cleaned
  } finally {
    URL.revokeObjectURL(objectUrl)
    await worker.terminate()
  }
}
