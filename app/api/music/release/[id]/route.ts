import { PUBLIC_CATALOGUE_WHERE, isPublicCatalogueItem } from "@/lib/catalogueVisibility";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PUBLIC_ARTIST_SELECT } from "@/lib/musicHubServer";
import { withSharedMusicMedia } from "@/lib/musicMediaServer";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Missing release ID" },
        { status: 400 }
      );
    }

    // Existing music links may contain either a product ID or a release ID.
    const product = await prisma.musicProduct.findFirst({
      where: {
        OR: [{ id }, { releaseId: id }],
        ...PUBLIC_CATALOGUE_WHERE,
      },
      select: {
        id: true,
        releaseId: true,
        price: true,
        itemType: true,
        stock: true,
        release: {
          select: {
            id: true,
            title: true,
            type: true,
            coverUrl: true,
            description: true,
            genre: true,
            catalogNo: true,
            releaseDate: true,
            featured: true,
            standardLinks: true,
            packageNote: true,
            artist: {
              select: PUBLIC_ARTIST_SELECT,
            },
            songs: {
              orderBy: { trackNo: "asc" },
              select: {
                id: true,
                title: true,
                artistId: true,
                duration: true,
                audioUrl: true,
                promoVideoUrl: true,
                musicVideoUrl: true,
                coverUrl: true,
                isrc: true,
                trackNo: true,
                price: true,
                sellIndividually: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Release not found" },
        { status: 404 }
      );
    }

    // The paid full-release download file is intentionally excluded.
    const songs = await withSharedMusicMedia(product.release.songs, product.release.artist);
    return NextResponse.json({ ...product, release: { ...product.release, songs } });
  } catch (error) {
    console.error("GET /api/music/release/[id] error:", error);

    return NextResponse.json(
      { error: "Failed to load release" },
      { status: 500 }
    );
  }
}
