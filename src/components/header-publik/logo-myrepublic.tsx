import styles from "./logo-myrepublic.module.css";

export function LogoMyRepublic() {
  return (
    <span className={styles["permukaan-logo"]}>
      <img
        src="/images/logo-myrepublic.webp"
        width={480}
        height={95}
        alt="MyRepublic Indonesia"
        loading="eager"
        decoding="async"
        className={styles["gambar-logo"]}
      />
    </span>
  );
}
