import { FinancialProfile, CryptoAsset } from '../types';

export const refreshCryptoPrices = async (profile: FinancialProfile): Promise<FinancialProfile> => {
    // FIX: Ensure the type guard returns a boolean by using `!!` to convert the truthy/falsy string to a boolean.
    const cryptoAssets = profile.investments.items.filter((i): i is CryptoAsset => i.investment_type === 'crypto' && !!i.api_id);
    if (cryptoAssets.length === 0) {
        return profile;
    }

    const ids = cryptoAssets.map(asset => asset.api_id).join(',');
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`CoinGecko API responded with status: ${response.status}`);
        }
        const prices = await response.json();

        const updatedProfile = JSON.parse(JSON.stringify(profile));
        
        updatedProfile.investments.items.forEach((item: any) => {
            if (item.investment_type === 'crypto' && item.api_id in prices && prices[item.api_id].usd) {
                item.last_price = prices[item.api_id].usd;
            }
        });

        return updatedProfile;

    } catch (error) {
        console.error("Could not fetch crypto prices:", error);
        // Return original profile on error
        return profile;
    }
};