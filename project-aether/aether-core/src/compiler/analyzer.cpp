#include "../../include/aether.h"
#include <iostream>
#include <iomanip>
#include <string>

class AetherAnalyzer {
private:
    // Helper to get the Opcode name as text
    static std::string get_opcode_name(OpCode op) {
        const char* names[] = {
            "PUSH", "POP", "ADD", "SUB", "MUL", "DIV", 
            "STORE", "LOAD", "CMP", "JMP", "JEQ", "JNE", 
            "PRINT", "HALT"
        };
        return names[static_cast<int>(op)];
    }

    // Reverse lookup: Find which OpCode a random byte belongs to
    static OpCode decode_byte(uint8_t byte, const AetherKey& key) {
        for (int i = 0; i < static_cast<int>(OpCode::COUNT); i++) {
            if (key.map[i] == byte) return static_cast<OpCode>(i);
        }
        return OpCode::HALT; // Fallback
    }

public:
    static void print_hexdump(const AetherBinary& program) {
        std::cout << "\n=======================================================\n";
        std::cout << "[ AETHER HEX DUMP ANALYZER ]\n";
        std::cout << "=======================================================\n";
        std::cout << std::left << std::setw(10) << "ADDR" 
                  << std::setw(15) << "MUTATED HEX" 
                  << std::setw(15) << "ORIGINAL INSTRUCTION" << "\n";
        std::cout << "-------------------------------------------------------\n";

        int ip = 0;
        while (ip < program.bytecode.size()) {
            uint8_t byte = program.bytecode[ip];
            OpCode op = decode_byte(byte, program.key);

            // Print the Address
            std::cout << "0x" << std::right << std::setfill('0') << std::setw(4) << std::hex << ip << "    ";
            
            // Print the Mutated Hex
            std::cout << "0x" << std::setw(2) << std::hex << std::uppercase << (int)byte << "           ";

            // Print the Original Meaning
            std::cout << std::left << std::setfill(' ') << std::setw(10) << get_opcode_name(op);

            // Handle Operands (Numbers attached to commands)
            if (op == OpCode::PUSH || op == OpCode::STORE || op == OpCode::LOAD || 
                op == OpCode::JMP || op == OpCode::JEQ || op == OpCode::JNE) {
                
                ip++; // Move to the number
                if (ip < program.bytecode.size()) {
                    std::cout << std::dec << (int)program.bytecode[ip];
                }
            }
            std::cout << "\n";
            ip++;
        }
        std::cout << "=======================================================\n";
        std::cout << std::dec; // Reset terminal to standard decimal mode
    }
};