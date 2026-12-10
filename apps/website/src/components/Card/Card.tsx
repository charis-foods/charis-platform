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
}>

export default function Card({ marginTop, marginBottom, marginLeft, marginRight, image, name, description, width, height, to }: CardProps): ReactElement {
  useAos();

  return (
    <Link className="card" to={to}>
      <img
        src={image}
        alt=""
        className="card__image"
        data-aos="fade-up"
        style={{
          marginTop: marginTop,
          marginBottom: marginBottom,
          marginLeft: marginLeft,
          marginRight: marginRight,
          width: width,
          height: height,
        }}
      />
      <div className="card__content">
        <span className="card__name">{name}</span>
        <span className="card__description">{description}</span>
      </div>
    </Link>
  );
}

