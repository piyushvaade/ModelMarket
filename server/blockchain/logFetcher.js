const { ethers } = require('ethers');

/**
 * Advanced Adaptive Log Fetcher
 * Requirements fulfilled: 
 * - Adaptive chunking (100 -> failure -> 50 -> 25 -> 10)
 * - Progressive scaling (increases size after 2 consecutive successes)
 * - Exponential backoff retry
 * - Rate limiting
 */
async function fetchLogsAdaptive(provider, filter, options = {}) {
    const {
        fromBlock,
        toBlock,
        initialChunkSize = 100,
        maxRetries = 5,
        minChunkSize = 5,
        rateLimitDelay = 300 // ms
    } = options;

    let currentBlock = fromBlock;
    let currentChunkSize = initialChunkSize;
    let allLogs = [];
    let consecutiveSuccesses = 0;

    while (currentBlock <= toBlock) {
        const targetBlock = Math.min(currentBlock + currentChunkSize - 1, toBlock);
        let success = false;
        let retryCount = 0;

        while (!success && retryCount < maxRetries) {
            try {
                // Rate limit protection
                await new Promise(r => setTimeout(r, rateLimitDelay));

                const logs = await provider.getLogs({
                    ...filter,
                    fromBlock: currentBlock,
                    toBlock: targetBlock
                });

                allLogs = allLogs.concat(logs);
                console.log(`[LogFetcher] Success: ${currentBlock} - ${targetBlock} (${logs.length} logs)`);
                
                success = true;
                consecutiveSuccesses++;

                // Progressive Scaling
                if (consecutiveSuccesses >= 2 && currentChunkSize < initialChunkSize) {
                    currentChunkSize = Math.min(currentChunkSize * 2, initialChunkSize);
                    consecutiveSuccesses = 0;
                }

                currentBlock = targetBlock + 1;
            } catch (error) {
                consecutiveSuccesses = 0;
                const errorMsg = error.message.toLowerCase();

                if (errorMsg.includes("block range") || errorMsg.includes("limit") || errorMsg.includes("too large")) {
                    currentChunkSize = Math.max(Math.floor(currentChunkSize / 2), minChunkSize);
                    console.warn(`[LogFetcher] Range too large. Reducing to ${currentChunkSize} blocks...`);
                    break; // Re-calculate targetBlock in outer loop
                } else {
                    retryCount++;
                    const delay = Math.pow(2, retryCount) * 1000;
                    console.warn(`[LogFetcher] RPC Error. Retrying in ${delay}ms...`);
                    await new Promise(r => setTimeout(r, delay));
                }
            }
        }

        if (!success && retryCount >= maxRetries) {
            throw new Error(`[LogFetcher] Critical failure at block ${currentBlock} after ${maxRetries} retries.`);
        }
    }

    return allLogs;
}

module.exports = { fetchLogsAdaptive };
