import "server-only";
export async function productPreorderLock(tx: any, productId: string) {
  await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))::text AS locked", `clothing-preorder-product:${productId}`);
}
