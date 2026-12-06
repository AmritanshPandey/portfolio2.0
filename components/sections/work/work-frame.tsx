import Image from "next/image"
import clsx from "clsx"
import { STUDY_PICTURES } from "@/components/study/study-pictures"
import { workItems } from "@/lib/data"

/**
 * A study's picture, the same on the home deck, in its hero and in the next
 * link, so opening a study grows one frame into the other.
 *
 * With media (lib/data/work.ts `media`, files under public/work/<slug>/) it
 * shows the loop or the image; a loop starts paused and the home deck plays
 * it while its card is on screen (work-deck-motion.tsx). Without media it
 * shows the study's own coded picture (study-pictures.tsx), the one its case
 * study opens with; only a study with neither holds a placeholder.
 */
export function WorkFrame({ slug }: { slug: string }) {
  const index = workItems.findIndex((w) => w.href === `/work/${slug}`)
  const item = workItems[index]
  if (!item) return null
  const ref = String(item.order).padStart(2, "0")
  const media = item.media
  const picture = STUDY_PICTURES[slug]

  return (
    <div
      data-work-frame={slug}
      data-media={media ? media.kind : undefined}
      className="relative aspect-[16/10] w-full overflow-hidden [container-type:inline-size] rounded-[4px] bg-foreground/[0.04] ring-1 ring-inset ring-foreground/[0.08]"
    >
      {media?.kind === "video" ? (
        <video
          data-work-video
          muted
          loop
          playsInline
          preload="none"
          poster={media.poster}
          aria-label={media.alt}
          width={media.width}
          height={media.height}
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src={media.src} />
        </video>
      ) : media ? (
        <Image
          src={media.src}
          alt={media.alt}
          fill
          sizes="(max-width: 768px) 92vw, 66vw"
          className="object-cover"
          unoptimized={media.src.endsWith(".gif")}
        />
      ) : picture ? (
        // The study's own coded picture, laid out at one width and scaled to
        // the frame, so it reads the same on the home deck and in a hero.
        <div data-work-picture className={clsx("absolute inset-0", picture.surface)}>
          <div className="study-picture">
            <div className={picture.fit} role="img" aria-label={picture.label}>
              {picture.node}
            </div>
          </div>
        </div>
      ) : (
        <div data-work-placeholder aria-hidden className="absolute inset-0 flex flex-col justify-between p-[5%]">
          <p className="ledger-label flex justify-between gap-4">
            <span>Video to come</span>
            <span>16:10</span>
          </p>
          <p className="font-[760] leading-[0.8] tracking-[-0.05em] text-foreground/[0.12] [font-size:clamp(4.5rem,13cqw,11rem)] [font-variation-settings:'wdth'_104]">
            {ref}
          </p>
        </div>
      )}
    </div>
  )
}
