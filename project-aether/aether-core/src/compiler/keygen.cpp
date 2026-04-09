#include "../../include/aether.h"
#include <random>
#include <algorithm>
#include <iostream>
#include <iomanip>

class KeyGenerator {
public:
    static AetherKey generate_key() {
        AetherKey new_key;
        std::vector<uint8_t> pool(256);
        
        // Fill pool with all possible byte values (0x00 to 0xFF)
        for (int i = 0; i < 256; i++) {
            pool[i] = static_cast<uint8_t>(i);
        }

        // Shuffle the pool securely
        std::random_device rd;
        std::mt19937 g(rd());
        std::shuffle(pool.begin(), pool.end(), g);

        // Map the first few random bytes to our OpCodes
        for (int i = 0; i < static_cast<int>(OpCode::COUNT); i++) {
            new_key.map[i] = pool[i];
        }

        return new_key;
    }

    // Helper function just to print the key nicely to the terminal
    static void print_key(const AetherKey& key) {
        std::cout << "--- [ AETHER POLYMORPHIC KEY ] ---\n";
        const char* names[] = {"PUSH", "POP", "ADD", "SUB", "PRINT", "HALT"};
        
        for (int i = 0; i < static_cast<int>(OpCode::COUNT); i++) {
            std::cout << names[i] << " -> 0x" 
                      << std::hex << std::uppercase << std::setw(2) << std::setfill('0') 
                      << (int)key.map[i] << "\n";
        }
        std::cout << "----------------------------------\n";
        std::cout << std::dec; // Reset to decimal
    }
};