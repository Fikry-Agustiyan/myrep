import styles from "./logo-myrepublic.module.css";

export function LogoMyRepublic() {
  return (
    <span className={styles["permukaan-logo"]}>
      <img
        src="/images/logo-myrepublic.webp"
        width={1920}
        height={379}
        alt="MyRepublic Indonesia"
        decoding="async"
        className={styles["gambar-logo"]}
      />
    </span>
  );
}
