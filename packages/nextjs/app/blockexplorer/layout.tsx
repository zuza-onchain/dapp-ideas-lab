import { APP_DESCRIPTION, APP_NAME } from "~~/utils/appConfig";
import { getMetadata } from "~~/utils/scaffold-eth/getMetadata";

export const metadata = getMetadata({
  title: `${APP_NAME} Block Explorer`,
  description: APP_DESCRIPTION,
});

const BlockExplorerLayout = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};

export default BlockExplorerLayout;
