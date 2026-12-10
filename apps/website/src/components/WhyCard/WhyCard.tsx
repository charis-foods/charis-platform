import type { ReactElement } from "react";
import { useAos } from "../../aos";
import "./WhyCard.css";

type WhyCardProps = Readonly<{
  image?: string
  description?: string
  width?: number | string
  height?: number | string
}>

export default function WhyCard({ image, description, width, height }: WhyCardProps): ReactElement {
  useAos();
  return (
    <div className="whyCard">
      <div className="whyCard__topContainer" data-aos="flip-right">
        <div className="whyCard__imageContainer">
          <img
            src={image}
            alt=""
            className="whyCard__image"
            style={{
              width: width,
              height: height,
            }}
          />
        </div>
      </div>
      <div className="whyCard__content">
        <span className="whyCard__description">{description}</span>
      </div>
    </div>
  );
}

