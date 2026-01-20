import type { Database } from "@/types/database";

type AuditLogRow = Database["public"]["Tables"]["audit_logs"]["Row"];

/**
 * Translate audit log row into human-readable description
 */
export function translateAuditLog(log: AuditLogRow): string {
  const { action, target, metadata } = log;

  switch (action) {
    /* =====================
       AUTH
    ===================== */
    case "LOGIN_SUCCESS":
      return "Berhasil login ke dashboard";

    case "LOGIN_FAILED":
      return "Gagal login (email atau password salah)";

    case "LOGIN_DENIED":
      return "Login ditolak (bukan akun admin)";

    case "LOGOUT":
      return `Baru saja logout dari dashboard`;

    /* =====================
       ACCOUNT / ADMIN
    ===================== */
    case "CREATE_ADMIN":
      return `Menambahkan akun admin baru (${target})`;

    case "DELETE_ADMIN":
      return `Menonaktifkan akun admin (${target})`;

    case "UPDATE_ROLE":
      if (metadata?.from && metadata?.to) {
        return `Mengubah role ${target} dari ${metadata.from} ke ${metadata.to}`;
      }
      return `Mengubah role ${target}`;

    /* =====================
       PRODUCT
    ===================== */
    case "ADD_STOCK":
      return formatAddStock(metadata);

    case "UPDATE_PRODUCT":
      return formatUpdateProduct(metadata);

    case "CREATE_PRODUCT":
      return `Menambahkan produk baru (${metadata?.product_name ?? target})`;

    case "DELETE_PRODUCT":
      return `Menghapus produk (${metadata?.product_name ?? target})`;

    /* =====================
       ORDER
    ===================== */
    case "ORDER_STATUS_UPDATE":
      if (metadata?.from && metadata?.to) {
        return `Mengubah status order ${target} dari ${metadata.from} ke ${metadata.to}`;
      }
      return `Mengubah status order ${target}`;

    case "MARK_SHIPPED":
      return `Menandai order ${target} sebagai dikirim`;

    case "MARK_READY":
      return `Menandai order ${target} siap diambil`;

    case "MARK_COMPLETED":
      return `Menyelesaikan order ${target}`;

    /* =====================
       FALLBACK
    ===================== */
    default:
      return `Melakukan aksi ${action.replaceAll("_", " ").toLowerCase()}`;
  }
}

/* =====================
   HELPERS
===================== */

function formatAddStock(metadata?: Record<string, any>) {
  if (!metadata) return "Menambahkan stok produk";

  const name = metadata.product_name ?? "produk";
  const added = metadata.added;
  const before = metadata.before;
  const after = metadata.after;

  if (added != null && before != null && after != null) {
    return `Menambahkan stok ${name} sebanyak ${added} (stok ${before} → ${after})`;
  }

  return `Menambahkan stok ${name}`;
}

function formatUpdateProduct(metadata?: Record<string, any>) {
  if (!metadata) return "Mengubah data produk";

  const name = metadata.product_name ?? "produk";

  const changes = Object.keys(metadata)
    .filter((k) => !["product_name"].includes(k))
    .map((k) => k.replaceAll("_", " "));

  if (changes.length > 0) {
    return `Mengubah ${changes.join(", ")} pada ${name}`;
  }

  return `Mengubah data ${name}`;
}
