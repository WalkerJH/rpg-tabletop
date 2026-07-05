import { Route, Router } from "@solidjs/router";
import { TabletopScene } from "./pages/tabletopScene";

// import { SessionTabletop } from "./pages/sessionTabletop";
// import { Tabletop } from "./pages/tabletop";

const App = () => (
  <Router>
    <Route path="/" component={TabletopScene} />
    {/* <Route path="/" component={Home} />
    <Route path="/tabletop" component={Tabletop} />
    <Route path="/session/:sessionId" component={SessionTabletop} /> */}
  </Router>
);

export default App;
