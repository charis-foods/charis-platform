import type { ReactElement } from "react";
import { Link } from "react-router-dom";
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
  to: string
  mobileImageleft?: number | string
  aos?: string | undefined
  aosDelay?: number | undefined
}>

export default function Card({ marginTop, marginBottom, marginLeft, marginRight, image, name, description, width, height, to, mobileImageleft, aos = "fade-up", aosDelay }: CardProps): ReactElement {
  useAos();

  return (
    <Link className="productsScrollerCard" to={to}>
      <img
        src={image}
        alt=""
        className="productsScrollerCard__imageMobile"
        data-aos={aos} data-aos-delay={aosDelay}
        style={{ marginLeft: mobileImageleft }}
      />
      <img
        src={image}
        alt=""
        className="productsScrollerCard__image"
        data-aos={aos} data-aos-delay={aosDelay}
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
    </Link>
  );
}

