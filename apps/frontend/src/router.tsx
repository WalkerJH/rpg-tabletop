import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppHeader } from "./appHeader";
import { Home } from "./features/home/home";
import { TabletopScene } from "./features/tabletopScene/tabletopScene";

const Router = () => (
  <BrowserRouter>
    <AppHeader />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/scene/:id" element={<TabletopScene />} />
    </Routes>
  </BrowserRouter>
);

export default Router;
