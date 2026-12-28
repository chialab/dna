/**
 * The nonce set with `setNonce`.
 */
let configuredNonce: string | undefined;

/**
 * Set the nonce of the `<style>` elements created by DNA, for the pages with a Content Security Policy.
 * It takes precedence over the `csp-nonce` meta tag of the page.
 * Call it before the components are defined: the styles that are already in the page do not change.
 * @param nonce The nonce of the current response, or `undefined` to use the one of the meta tag.
 */
export const setNonce = (nonce: string | undefined): void => {
    configuredNonce = nonce;
};

/**
 * Get the nonce for the `<style>` elements: the one set with `setNonce`, or the one of the `csp-nonce` meta tag.
 * @returns The nonce, or `undefined` if the page does not have one.
 */
export const getNonce = (): string | undefined => {
    if (configuredNonce || typeof document === 'undefined') {
        return configuredNonce;
    }

    const meta = document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"], meta[name="csp-nonce"]');
    // browsers hide the value of the `nonce` attribute, but not the one of the property
    return meta?.nonce || meta?.content || undefined;
};
