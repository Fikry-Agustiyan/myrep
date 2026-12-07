import styles from "./uji-toolchain.module.css";

export function UjiToolchain() {
  return (
    <section className={styles["kartu-uji-toolchain"]} aria-label="Verifikasi Fondasi Aplikasi">
      <span className={styles["lencana-uji-toolchain"]}>100% Fiber Optic Unlimited</span>
      <h1 className="font-display text-3xl font-bold leading-tight text-base-white">
        MyRepublic Indonesia Siap Melayani Kebutuhan Internet Anda
      </h1>
      <p className="text-base leading-relaxed text-base-white">
        Koneksi internet fiber simetris 1:1 tanpa batas kuota untuk rumah, hiburan streaming, dan
        kebutuhan bisnis modern.
      </p>
    </section>
  );
}
