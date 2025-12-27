import { create } from 'zustand';
import { GameState, GameResult, AvatarId, StrategyId } from '@bvb/shared';

const API_URL = 'https://bull-bear-api.vercel.app/api';
const GAME_ID = 'default';

interface GameStore {
    gameState: GameState | null;
    gameResults: GameResult[] | null;
    isConnected: boolean;
    playerName: string;
    playerId: string | null;
    pollingInterval: number | null;

    connect: (name: string) => void;
    joinGame: () => void;
    selectAvatar: (avatarId: AvatarId) => void;
    selectStrategy: (strategyId: StrategyId) => void;
    buyAsset: (assetId: string, amount: number) => void;
    sellAsset: (assetId: string, amount: number) => void;
    usePowerUp: (powerUpId: string) => void;
    playAgain: () => void;
    startPolling: () => void;
    stopPolling: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
    gameState: null,
    gameResults: null,
    isConnected: false,
    playerName: '',
    playerId: null,
    pollingInterval: null,

    startPolling: () => {
        const interval = window.setInterval(async () => {
            try {
                const response = await fetch(`${API_URL}/game/state?gameId=${GAME_ID}`);
                if (response.ok) {
                    const gameState = await response.json();
                    set({ gameState });
                    
                    // Check if game is finished and fetch results
                    if (gameState.phase === 'FINISHED' && !get().gameResults) {
                        const resultsResponse = await fetch(`${API_URL}/game/results?gameId=${GAME_ID}`);
                        if (resultsResponse.ok) {
                            const results = await resultsResponse.json();
                            set({ gameResults: results });
                        }
                    }
                }
            } catch (error) {
                console.error('Polling error:', error);
            }
        }, 1000); // Poll every second

        set({ pollingInterval: interval as any });
    },

    stopPolling: () => {
        const { pollingInterval } = get();
        if (pollingInterval) {
            clearInterval(pollingInterval);
            set({ pollingInterval: null });
        }
    },

    connect: async (name: string) => {
        console.log('Connecting to server with name:', name);
        try {
            const response = await fetch(`${API_URL}/game/join`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, gameId: GAME_ID })
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Joined game:', data);
                set({ 
                    isConnected: true, 
                    playerName: name,
                    playerId: data.playerId,
                    gameState: data.gameState
                });
                
                // Start polling for game state updates
                get().startPolling();
                
                // Auto-start game for simplicity
                setTimeout(async () => {
                    try {
                        await fetch(`${API_URL}/game/start`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ gameId: GAME_ID })
                        });
                    } catch (error) {
                        console.error('Failed to start game:', error);
                    }
                }, 1000);
            } else {
                console.error('Failed to join game');
            }
        } catch (error) {
            console.error('Connection error:', error);
        }
    },

    joinGame: () => {
        // Handled in connect
    },

    selectAvatar: async (avatarId: AvatarId) => {
        const { playerId } = get();
        if (!playerId) return;

        try {
            const response = await fetch(`${API_URL}/game/avatar`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId, avatarId, gameId: GAME_ID })
            });

            if (response.ok) {
                const gameState = await response.json();
                set({ gameState });
            }
        } catch (error) {
            console.error('Failed to select avatar:', error);
        }
    },

    selectStrategy: async (strategyId: StrategyId) => {
        const { playerId } = get();
        if (!playerId) return;

        try {
            const response = await fetch(`${API_URL}/game/strategy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId, strategyId, gameId: GAME_ID })
            });

            if (response.ok) {
                const gameState = await response.json();
                set({ gameState });
            }
        } catch (error) {
            console.error('Failed to select strategy:', error);
        }
    },

    buyAsset: async (assetId: string, amount: number) => {
        const { playerId } = get();
        if (!playerId) return;

        try {
            const response = await fetch(`${API_URL}/game/buy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId, assetId, amount, gameId: GAME_ID })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.gameState) {
                    set({ gameState: data.gameState });
                }
            } else {
                const error = await response.json();
                console.error('Failed to buy asset:', error);
            }
        } catch (error) {
            console.error('Failed to buy asset:', error);
        }
    },

    sellAsset: async (assetId: string, amount: number) => {
        const { playerId } = get();
        if (!playerId) return;

        try {
            const response = await fetch(`${API_URL}/game/sell`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId, assetId, amount, gameId: GAME_ID })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.gameState) {
                    set({ gameState: data.gameState });
                }
            } else {
                const error = await response.json();
                console.error('Failed to sell asset:', error);
            }
        } catch (error) {
            console.error('Failed to sell asset:', error);
        }
    },

    usePowerUp: async (powerUpId: string) => {
        const { playerId } = get();
        if (!playerId) return;

        try {
            const response = await fetch(`${API_URL}/game/powerup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ playerId, powerUpId, gameId: GAME_ID })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.gameState) {
                    set({ gameState: data.gameState });
                }
            }
        } catch (error) {
            console.error('Failed to use power-up:', error);
        }
    },

    playAgain: async () => {
        try {
            const response = await fetch(`${API_URL}/game/reset`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ gameId: GAME_ID })
            });

            if (response.ok) {
                const gameState = await response.json();
                set({ gameState, gameResults: null });
                
                // Restart game
                setTimeout(async () => {
                    await fetch(`${API_URL}/game/start`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ gameId: GAME_ID })
                    });
                }, 1000);
            }
        } catch (error) {
            console.error('Failed to reset game:', error);
        }
    }
}));
