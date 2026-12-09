import type { ReactElement } from "react";
import { BsArrowRightShort, BsBoxSeam } from "react-icons/bs";
import { MdLocationOn, MdStorefront } from "react-icons/md";
import soldNear from "../../assets/SoldNear.webp";
import { PageButton } from "../ForPages/ForPages";
import "./HomeSections.css";

export function HomeWhere(): ReactElement {
  return (
    <section className="forPage homeSection homeSection--cream" aria-labelledby="home-where">
      <div className="forPage__inner forPage__band forPage__side">
        <div className="forPage__bandSide">
          <img src={soldNear} alt="" className="forPage__soldPicture" data-aos="fade-up" />
        </div>
        <div className="forPage__bandText">
          <span className="forPage__label">Where To Buy</span>
          <h2 id="home-where" className="forPage__big">Find Charis near you</h2>
          <p className="forPage__lead">Find a supermarket, store or distributor near you that sells Charis Foods.</p>
          <div className="forPage__buttons">
            <PageButton to="/where" aos="fade-up" icon={<MdLocationOn />}>Find a shop</PageButton>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeWork(): ReactElement {
  return (
    <section className="forPage homeSection" aria-labelledby="home-work">
      <div className="forPage__inner forPage__side forPage__centre">
        <h2 id="home-work" className="forPage__heading">Work with Charis</h2>
        <div className="forPage__ways homeSection__ways">
          <div className="forPage__wayCard">
            <span className="forPage__iconCircle" data-aos="zoom-in" aria-hidden="true"><BsBoxSeam /></span>
            <span className="forPage__wayLabel">For distributors</span>
            <h3 className="forPage__cardTitle">Become a Charis distributor</h3>
            <p className="forPage__cardText">Buy Charis Foods in bulk at distributor prices and resell in your area, or earn by bringing Charis to supermarkets.</p>
            <PageButton to="/distributors" aos="fade-right" icon={<BsArrowRightShort />}>For distributors</PageButton>
          </div>
          <div className="forPage__wayCard">
            <span className="forPage__iconCircle" data-aos="zoom-in" aria-hidden="true"><MdStorefront /></span>
            <span className="forPage__wayLabel">For supermarkets</span>
            <h3 className="forPage__cardTitle">Stock Charis Foods in your store</h3>
            <p className="forPage__cardText">Wholesome breakfast and family foods, delivered straight to your branch on terms we agree with you.</p>
            <PageButton to="/supermarkets" aos="fade-left" icon={<BsArrowRightShort />}>For supermarkets</PageButton>
          </div>
        </div>
      </div>
    </section>
  );
}
