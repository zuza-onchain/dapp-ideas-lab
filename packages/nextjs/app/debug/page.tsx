import { DebugContracts } from "./_components/DebugContracts";
import type { NextPage } from "next";
import { APP_DESCRIPTION, APP_NAME } from "~~/utils/appConfig";
import { getMetadata } from "~~/utils/scaffold-eth/getMetadata";

export const metadata = getMetadata({
  title: `${APP_NAME} Debug`,
  description: APP_DESCRIPTION,
});

const Debug: NextPage = () => {
  return (
    <>
      <DebugContracts />
      <div className="text-center mt-6 sm:mt-8 bg-secondary px-4 py-8 sm:p-10">
        <h1 className="text-2xl sm:text-4xl my-0">Debug Contracts</h1>
        <p className="text-neutral">
          You can debug & interact with your deployed contracts here.
          <br /> Check{" "}
          <code className="italic bg-base-300 text-sm sm:text-base font-bold break-all px-1">
            packages / nextjs / app / debug / page.tsx
          </code>{" "}
        </p>
      </div>
    </>
  );
};

export default Debug;
