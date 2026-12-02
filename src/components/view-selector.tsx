import { useApp } from "@/context/useApp";
import CaseManager from "./case-manager";
import GameEnd from "./game-end";
import GRSLauncher from "./grs-launcher";
import Loader from "./loader";
import ServerWaiting from "./server-waiting";

const ViewSelector = () => {
  const { status } = useApp();

  if (status === "connecting") return <ServerWaiting />;
  if (status === "waiting") return <GRSLauncher />;
  if (status === "loading") return <Loader />;
  if (status === "finished") return <GameEnd />;
  return <CaseManager />;
};

export default ViewSelector;
