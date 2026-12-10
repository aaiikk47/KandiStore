/**
 * Fast client-side image resize + WebP/JPEG compression before Supabase Storage upload.
 * Turns 3–8 MB phone camera photos into ~80–160 KB crisp images in ~40ms.
 */
export async function compressImageForUpload(file, maxDimension = 1280, quality = 0.8) {
    if (typeof window === "undefined" || !file || !file.type?.startsWith("image/")) {
        return file;
    }
    // Skip GIFs (may be animated) or already tiny files (< 140 KB)
    if (file.type === "image/gif" || file.size < 140 * 1024) {
        return file;
    }

    try {
        const bitmap = await createImageBitmap(file);
        let { width, height } = bitmap;

        if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
            } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
            }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close?.();

        const blob = await new Promise((resolve) => {
            canvas.toBlob(
                (b) => {
                    if (b) return resolve(b);
                    canvas.toBlob((jb) => resolve(jb), "image/jpeg", quality);
                },
                "image/webp",
                quality
            );
        });

        if (!blob || blob.size >= file.size) {
            return file;
        }

        const ext = blob.type === "image/webp" ? "webp" : "jpg";
        const baseName = file.name.replace(/\.[^.]+$/, "");
        return new File([blob], `${baseName}.${ext}`, { type: blob.type });
    } catch {
        return file;
    }
}
