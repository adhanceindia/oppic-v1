/**
 * Validates password according to requirements:
 * - Minimum 8 characters
 * - At least 1 number
 * - At least 1 special character
 */
export function validatePassword(password: string): string | true {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long'
  }
  if (!/\d/.test(password)) {
    return 'Password must contain at least 1 number'
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return 'Password must contain at least 1 special character'
  }
  return true
}

/**
 * Validates uploaded file according to requirements:
 * - Formats: JPG, PNG, HEIC only
 * - Maximum size: 10MB
 * - Minimum dimensions: 512x512
 */
export interface FileValidationResult {
  valid: boolean
  error?: string
  details?: {
    field?: string
    value?: string | number
    constraint?: string
    suggestion?: string
  }
}

const ACCEPTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB in bytes
const MIN_DIMENSION = 512

export function validateFileFormat(file: File): FileValidationResult {
  const fileType = file.type.toLowerCase()

  if (!ACCEPTED_FORMATS.includes(fileType)) {
    const extension = file.name.split('.').pop()?.toLowerCase()
    return {
      valid: false,
      error: `File format '${extension}' is not supported`,
      details: {
        field: 'file',
        value: file.name,
        constraint: 'Must be JPG, PNG, or HEIC',
        suggestion: 'Convert your image to JPG or PNG format',
      },
    }
  }

  return { valid: true }
}

export function validateFileSize(file: File): FileValidationResult {
  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
    return {
      valid: false,
      error: `File size ${sizeMB}MB exceeds the maximum allowed size of 10MB`,
      details: {
        field: 'file',
        value: `${sizeMB}MB`,
        constraint: 'Maximum 10MB',
        suggestion: 'Compress your image or use a smaller file',
      },
    }
  }

  return { valid: true }
}

export async function validateImageDimensions(file: File): Promise<FileValidationResult> {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)

      if (img.width < MIN_DIMENSION || img.height < MIN_DIMENSION) {
        resolve({
          valid: false,
          error: `Image dimensions ${img.width}x${img.height} are below the minimum required size of 512x512 pixels`,
          details: {
            field: 'file',
            value: `${img.width}x${img.height}`,
            constraint: 'Minimum 512x512 pixels',
            suggestion: 'Use a higher resolution image',
          },
        })
      } else {
        resolve({ valid: true })
      }
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({
        valid: false,
        error: 'Unable to read image dimensions',
        details: {
          field: 'file',
          suggestion: 'Ensure the file is a valid image',
        },
      })
    }

    img.src = url
  })
}

export async function validateUploadFile(file: File): Promise<FileValidationResult> {
  // Check format
  const formatResult = validateFileFormat(file)
  if (!formatResult.valid) {
    return formatResult
  }

  // Check size
  const sizeResult = validateFileSize(file)
  if (!sizeResult.valid) {
    return sizeResult
  }

  // Check dimensions
  const dimensionsResult = await validateImageDimensions(file)
  if (!dimensionsResult.valid) {
    return dimensionsResult
  }

  return { valid: true }
}
