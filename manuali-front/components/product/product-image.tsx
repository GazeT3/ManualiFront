"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export function ProductImage({
  src,
  alt,
  className,
}: {
  src?: string
  alt: string
  className?: string
}) {
  const [imageFailed, setImageFailed] = useState(false)

  if (!src || imageFailed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageIcon className="size-8" aria-hidden />
      </div>
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={480}
      unoptimized
      onError={() => setImageFailed(true)}
      className={cn("object-cover", className)}
    />
  )
}
