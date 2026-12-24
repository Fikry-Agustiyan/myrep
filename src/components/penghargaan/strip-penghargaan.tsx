import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { DAFTAR_PENGHARGAAN } from "@/lib/katalog/gambar-resmi";
import styles from "./strip-penghargaan.module.css";

export function StripPenghargaan() {
  return (
    <section aria-labelledby="judul-penghargaan" className={styles["section-penghargaan"]}>
      <div className={styles["wadah"]}>
        <h2 id="judul-penghargaan" className={styles["judul"]}>
          Penghargaan & Sertifikasi
        </h2>
        <ul className={styles["grid"]}>
          {DAFTAR_PENGHARGAAN.map((item) => (
            <li key={item.gambar} className={styles["kartu"]}>
              <GambarResmi
                src={item.gambar}
                alt={item.nama}
                width={180}
                height={120}
                loading="eager"
                className={styles["gambar"]}
              />
              <span className={styles["nama"]}>{item.nama}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
