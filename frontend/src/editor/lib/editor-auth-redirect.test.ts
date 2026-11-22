import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildLoginUrl,
  getEditorReturnTo,
  rememberPurchaseTermsBeforeLogin,
  takePurchaseTermsBeforeLogin,
} from "./editor-auth-redirect";

describe("getEditorReturnTo", () => {
  it("includes the site id when editing an existing site", () => {
    assert.equal(
      getEditorReturnTo("site-1", "alpine-rings"),
      "/editor?site=site-1&template=alpine-rings",
    );
  });

  it("omits the site param when there is no site yet", () => {
    assert.equal(getEditorReturnTo(undefined, "alpine-rings"), "/editor?template=alpine-rings");
  });

  it("URL-encodes ids that contain special characters", () => {
    assert.equal(
      getEditorReturnTo("site with space", "tpl&x"),
      "/editor?site=site%20with%20space&template=tpl%26x",
    );
  });

  it("returns to the requested step, so a login from checkout lands on the publish step", () => {
    assert.equal(
      getEditorReturnTo(undefined, "alpine-rings", "publish"),
      "/editor?template=alpine-rings&step=publish",
    );
    assert.equal(
      getEditorReturnTo("site-1", "alpine-rings", "publish"),
      "/editor?site=site-1&template=alpine-rings&step=publish",
    );
  });
});

describe("purchase terms across login", () => {
  function memoryStorage() {
    const items = new Map<string, string>();
    return {
      getItem: (key: string) => items.get(key) ?? null,
      removeItem: (key: string) => void items.delete(key),
      setItem: (key: string, value: string) => void items.set(key, value),
    };
  }

  it("restores consent once after it was remembered", () => {
    const storage = memoryStorage();
    rememberPurchaseTermsBeforeLogin(storage);

    assert.equal(takePurchaseTermsBeforeLogin(storage), true);
    assert.equal(takePurchaseTermsBeforeLogin(storage), false);
  });

  it("does not invent consent and survives blocked storage", () => {
    assert.equal(takePurchaseTermsBeforeLogin(memoryStorage()), false);

    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
      setItem: () => {
        throw new Error("blocked");
      },
    };
    assert.doesNotThrow(() => rememberPurchaseTermsBeforeLogin(blocked));
    assert.equal(takePurchaseTermsBeforeLogin(blocked), false);
  });
});

describe("buildLoginUrl", () => {
  it("encodes the returnTo value as a query param", () => {
    assert.equal(
      buildLoginUrl("/editor?template=alpine-rings"),
      "/auth?mode=login&returnTo=%2Feditor%3Ftemplate%3Dalpine-rings",
    );
  });
});
