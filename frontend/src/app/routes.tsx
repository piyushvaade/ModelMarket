import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Explore } from "./pages/Explore";
import { ModelDetail } from "./pages/ModelDetail";
import { Inference } from "./pages/Inference";
import { Results } from "./pages/Results";
import { MyActivity } from "./pages/MyActivity";
import { MyModels } from "./pages/MyModels";
import { Earnings } from "./pages/Earnings";
import { PublishModel } from "./pages/PublishModel";
import { Playground } from "./pages/Playground";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Explore },
      { path: "playground", Component: Playground },
      { path: "model/:id", Component: ModelDetail },
      { path: "inference/:id", Component: Inference },
      { path: "results/:id", Component: Results },
      { path: "activity", Component: MyActivity },
      { path: "my-models", Component: MyModels },
      { path: "earnings", Component: Earnings },
      { path: "publish", Component: PublishModel },
    ],
  },
]);
