import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import { TiLocation } from "react-icons/ti";
import "./ProductWhere.css";

export default function ProductWhere(): ReactElement {
  return (
    <div className="productWhere">
      <p className="productWhere__text">Find a shop near you that sells Charis Foods.</p>
      <Link className="productWhere__link" to="/where">
        <span className="productWhere__icon" aria-hidden="true"><TiLocation /></span>
        <span className="productWhere__label">Where to buy</span>
      </Link>
    </div>
  );
}
