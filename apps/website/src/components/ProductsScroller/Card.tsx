import type { ReactElement } from "react";
import { useAos } from "../../aos";
import "./Card.css";

type CardProps = Readonly<{
  marginTop?: number | string
  marginBottom?: number | string
  marginLeft?: number | string
  marginRight?: number | string
  image?: string
  name?: string
  description?: string
  width?: number | string
  height?: number | string
  onClick?: () => void
  mobileImageleft?: number | string
}>

export default function Card({ marginTop, marginBottom, marginLeft, marginRight, image, name, description, width, height, onClick, mobileImageleft }: CardProps): ReactElement {
  useAos();

  return (
    <div className="productsScrollerCard" onClick={onClick} data-aos="fade-up">
      <img
        src={image}
        alt=""
        className="productsScrollerCard__imageMobile"
        style={{ marginLeft: mobileImageleft }}
      />
      <img
        src={image}
        alt=""
        className="productsScrollerCard__image"
        style={{
          marginTop: marginTop,
          marginBottom: marginBottom,
          marginLeft: marginLeft,
          marginRight: marginRight,
          width: width,
          height: height,
        }}
      />
      <div className="productsScrollerCard__content">
        <span className="productsScrollerCard__name">{name}</span>
        <span className="productsScrollerCard__description">{description}</span>
      </div>
    </div>
  );
}

