"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { base, hardhat } from "viem/chains";
import { Bars3Icon, BugAntIcon } from "@heroicons/react/24/outline";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useOutsideClick, useTargetNetwork } from "~~/hooks/scaffold-eth";

type HeaderMenuLink = {
  label: string;
  href: string;
  icon?: React.ReactNode;
};

const isProductionApp = process.env.NEXT_PUBLIC_PRODUCTION === "true";

export const menuLinks: HeaderMenuLink[] = [
  { label: "Ideas", href: "/" },
  ...(isProductionApp
    ? []
    : [
        {
          label: "Debug",
          href: "/debug",
          icon: <BugAntIcon className="h-4 w-4" />,
        },
      ]),
];
const CLANKER_BUY_URL = "https://clanker.world/clanker/0xD378098b7fBC5db89f450fCC8363385022623B07";

export const HeaderMenuLinks = () => {
  const pathname = usePathname();

  return (
    <>
      {menuLinks.map(({ label, href, icon }) => {
        const isActive = pathname === href;
        return (
          <li key={href}>
            <Link
              href={href}
              passHref
              className={`${
                isActive
                  ? "rank-chip border border-base-300/70 shadow-sm"
                  : "text-base-content/80 border border-transparent hover:border-base-content/20"
              } focus:!bg-base-300/70 py-1.5 px-3 text-sm rounded-md gap-2 grid grid-flow-col items-center transition-colors`}
            >
              {icon}
              <span>{label}</span>
            </Link>
          </li>
        );
      })}
    </>
  );
};

/**
 * Site header
 */
export const Header = () => {
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  const burgerMenuRef = useRef<HTMLDetailsElement>(null);
  useOutsideClick(burgerMenuRef, () => {
    burgerMenuRef?.current?.removeAttribute("open");
  });

  return (
    <div className="sticky top-0 navbar graph-paper bg-base-200/95 backdrop-blur min-h-0 shrink-0 justify-between z-20 border-b border-base-content/10 px-1 sm:px-3 py-1 sm:py-0">
      <div className="navbar-start w-auto lg:w-1/2">
        <details className="dropdown" ref={burgerMenuRef}>
          <summary className="ml-1 btn btn-ghost btn-sm lg:hidden hover:bg-base-300/40 border border-base-content/10">
            <Bars3Icon className="h-1/2" />
          </summary>
          <ul
            className="menu menu-compact dropdown-content mt-3 p-2 shadow-sm bg-base-100 rounded-box w-52 border border-base-content/10"
            onClick={() => {
              burgerMenuRef?.current?.removeAttribute("open");
            }}
          >
            <HeaderMenuLinks />
          </ul>
        </details>
        <Link href="/" passHref className="flex items-center gap-2 sm:gap-3 ml-1 mr-2 sm:mr-4 shrink-0">
          <div className="flex relative w-10 h-10 sm:w-14 sm:h-14 rounded-md overflow-hidden ring-1 ring-primary/40 bg-base-100">
            <Image alt="ZUZA logo" className="cursor-pointer object-cover" fill src="/zuza-logo-labs.png" />
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="font-bold leading-tight text-base-content">$ZUZA Labs</span>
            <span className="text-xs font-mono text-base-content/70">
              Live on{" "}
              {targetNetwork.id === hardhat.id ? "Local" : targetNetwork.id === base.id ? "Base" : targetNetwork.name}
            </span>
          </div>
        </Link>
        <ul className="hidden lg:flex lg:flex-nowrap menu menu-horizontal px-1 gap-2">
          <HeaderMenuLinks />
        </ul>
      </div>
      <div className="navbar-end grow mr-1 sm:mr-3 gap-1 sm:gap-2">
        <Link
          href={CLANKER_BUY_URL}
          target="_blank"
          className="hidden lg:inline-flex mr-1 rounded-md border border-primary/60 bg-primary/12 px-3 py-2 text-xs font-medium text-base-content hover:bg-primary/20 transition"
        >
          Buy $ZUZA
        </Link>
        <RainbowKitCustomConnectButton />
        {isLocalNetwork && <FaucetButton />}
      </div>
    </div>
  );
};
