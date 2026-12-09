import { describe, expect, it } from "vitest";
import { Wallet } from "ethers";
import { DOCUMENTED_SIWE_TEST_VECTOR } from "../node-siwe";
import {
  prepareWalletLinkSiweMessage,
  verifyWalletLinkSiwe,
  walletLinkSiweStatement,
} from "../wallet-link-siwe";
import { saraktSiweAllowedHosts } from "../siwe-sarakt-allowlist";

describe("wallet-link SIWE", () => {
  it("verifyWalletLinkSiwe accepts a valid signed message", async () => {
    const wallet = new Wallet(DOCUMENTED_SIWE_TEST_VECTOR.privateKey);
    const nonce = "abcdef0123456789abcdef0123456789";
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 600_000).toISOString();
    const joinDomain = DOCUMENTED_SIWE_TEST_VECTOR.joinDomain;
    const chainId = String(DOCUMENTED_SIWE_TEST_VECTOR.chainId);

    const message = prepareWalletLinkSiweMessage({
      walletAddress: wallet.address,
      nonce,
      issuedAt,
      expirationTime: expiresAt,
      joinDomain,
      chainId,
    });

    expect(message).toContain(walletLinkSiweStatement());
    expect(message).toContain("urn:octa:purpose:wallet-link");

    const signature = await wallet.signMessage(message);
    const verified = await verifyWalletLinkSiwe(
      message,
      signature,
      {
        walletAddress: wallet.address,
        nonce,
        issuedAt,
        expirationTime: expiresAt,
        joinDomain,
        chainId,
      },
      new Date(),
    );

    expect(verified).toEqual({ ok: true, address: wallet.address.toLowerCase() });
  });

  it("returns domain_mismatch for disallowed domain", async () => {
    const wallet = new Wallet(DOCUMENTED_SIWE_TEST_VECTOR.privateKey);
    const nonce = "abcdef0123456789abcdef0123456789";
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 600_000).toISOString();
    const joinDomain = "https://evil.example";
    const chainId = "84532";

    const message = prepareWalletLinkSiweMessage({
      walletAddress: wallet.address,
      nonce,
      issuedAt,
      expirationTime: expiresAt,
      joinDomain,
      chainId,
    });
    const signature = await wallet.signMessage(message);

    const verified = await verifyWalletLinkSiwe(
      message,
      signature,
      {
        walletAddress: wallet.address,
        nonce,
        issuedAt,
        expirationTime: expiresAt,
        joinDomain,
        chainId,
      },
      new Date(),
    );

    expect(verified.ok).toBe(false);
    if (!verified.ok) {
      expect(verified.error).toBe("domain_mismatch");
    }
  });

  it("returns chain_mismatch when chain id differs from challenge", async () => {
    const wallet = new Wallet(DOCUMENTED_SIWE_TEST_VECTOR.privateKey);
    const nonce = "abcdef0123456789abcdef0123456789";
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 600_000).toISOString();
    const joinDomain = DOCUMENTED_SIWE_TEST_VECTOR.joinDomain;

    const message = prepareWalletLinkSiweMessage({
      walletAddress: wallet.address,
      nonce,
      issuedAt,
      expirationTime: expiresAt,
      joinDomain,
      chainId: "84532",
    });
    const signature = await wallet.signMessage(message);

    const verified = await verifyWalletLinkSiwe(
      message,
      signature,
      {
        walletAddress: wallet.address,
        nonce,
        issuedAt,
        expirationTime: expiresAt,
        joinDomain,
        chainId: "1",
      },
      new Date(),
    );

    expect(verified).toEqual({ ok: false, error: "chain_mismatch", message: "Chain ID mismatch" });
  });

  it("saraktSiweAllowedHosts includes sarakt.com defaults", () => {
    const hosts = saraktSiweAllowedHosts();
    expect(hosts.has("sarakt.com")).toBe(true);
    expect(hosts.has("www.sarakt.com")).toBe(true);
  });
});