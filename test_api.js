const API_URL = 'http://localhost:3000/api';

// Helper function for requests
async function request(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        const data = await response.json();
        return { status: response.status, data };
    } catch (error) {
        console.error(`Error fetching ${endpoint}:`, error.message);
        return null;
    }
}

async function runTests() {
    console.log("🚀 Starting API Tests...\n");

    // 1. Delete all existing games to start fresh
    console.log("1️⃣  Cleaning up old data...");
    await request('/games', 'DELETE');

    // 2. Create a new game
    console.log("\n2️⃣  Creating a new game...");
    const newGame = {
        title: "Zombie Outbreak",
        provider: "PG Soft",
        demo_link: "https://example.com/demo",
        image_url: "https://example.com/image.png",
        details: {
            rtp: "96.76%",
            volatility: "High",
            maxWin: "5000x",
            paylines: "1600 Ways",
            theme: "Horrors",
            releaseDate: "June 13th, 2024"
        }
    };
    const createRes = await request('/games', 'POST', newGame);
    console.log("   Status:", createRes.status);
    console.log("   ID:", createRes.data.id);
    const gameId = createRes.data.id;

    if (!gameId) {
        console.error("❌ Failed to create game. Aborting tests.");
        return;
    }

    // 3. Get all games
    console.log("\n3️⃣  Fetching all games...");
    const getAllRes = await request('/games');
    console.log("   Total games:", getAllRes.data.total);
    console.log("   First game title:", getAllRes.data.games[0]?.title);

    // 4. Update the game
    console.log("\n4️⃣  Updating game details...");
    const updateRes = await request(`/games/${gameId}`, 'PUT', {
        title: "Zombie Outbreak REMASTERED",
        details: { maxWin: "10000x" }
    });
    console.log("   Updated Title:", updateRes.data.title);
    console.log("   Updated MaxWin:", updateRes.data.details.maxWin);

    // 5. Test Interactions (View, Plus, Minus)
    console.log("\n5️⃣  Testing Interactions...");
    await request(`/games/${gameId}/view`, 'POST');
    await request(`/games/${gameId}/plus`, 'POST');
    await request(`/games/${gameId}/plus`, 'POST');
    await request(`/games/${gameId}/minus`, 'POST');
    
    const afterInteractionRes = await request(`/games/${gameId}`);
    console.log("   Views:", afterInteractionRes.data.view_count, "(Expected: 1)");
    console.log("   Plus:", afterInteractionRes.data.plus_count, "(Expected: 2)");
    console.log("   Minus:", afterInteractionRes.data.minus_count, "(Expected: 1)");

    // 6. Reset Counts
    console.log("\n6️⃣  Resetting Votes...");
    await request('/reset-counts', 'POST');
    const afterResetRes = await request(`/games/${gameId}`);
    console.log("   Plus after reset:", afterResetRes.data.plus_count, "(Expected: 0)");

    // 7. Delete Game
    console.log("\n7️⃣  Deleting Game...");
    const deleteRes = await request(`/games/${gameId}`, 'DELETE');
    console.log("   Delete success:", deleteRes.data.success);

    console.log("\n✅ Tests Completed!");
}

runTests();

