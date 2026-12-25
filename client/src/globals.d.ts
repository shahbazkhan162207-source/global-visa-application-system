declare module "*.css";
declare module "*.jpg";
declare module "*.png";
declare module "*.webp";
declare module "*.svg" {
  const src: string;
  export default src;
}
