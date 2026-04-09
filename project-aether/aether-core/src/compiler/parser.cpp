#include "../../include/aether.h"
#include "keygen.cpp"
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <map>

class AetherCompiler {
private:
    // Helper to map text words to our internal OpCodes
    static OpCode get_opcode_from_string(const std::string& token) {
        if (token == "PUSH") return OpCode::PUSH;
        if (token == "POP") return OpCode::POP;
        if (token == "ADD") return OpCode::ADD;
        if (token == "SUB") return OpCode::SUB;
        if (token == "MUL") return OpCode::MUL;
        if (token == "DIV") return OpCode::DIV;
        if (token == "STORE") return OpCode::STORE;
        if (token == "LOAD") return OpCode::LOAD;
        if (token == "CMP") return OpCode::CMP;
        if (token == "JMP") return OpCode::JMP;
        if (token == "JEQ") return OpCode::JEQ;
        if (token == "JNE") return OpCode::JNE;
        if (token == "PRINT") return OpCode::PRINT;
        if (token == "HALT") return OpCode::HALT;
        return OpCode::COUNT; // Invalid
    }

public:
    static AetherBinary compile_file(const std::string& filepath) {
        AetherBinary program;
        program.key = KeyGenerator::generate_key(); // Mutate!
        
        std::ifstream file(filepath);
        if (!file.is_open()) {
            std::cerr << "[!] Error: Cannot open source file: " << filepath << "\n";
            exit(1);
        }

        std::map<std::string, int> labels;
        std::string line, token;
        int current_address = 0;

        // ==========================================
        // PASS 1: Find all Labels (for Loops/Jumps)
        // ==========================================
        while (std::getline(file, line)) {
            std::istringstream iss(line);
            iss >> token;
            if (token.empty() || token[0] == ';') continue; // Skip comments

            if (token.back() == ':') {
                // It's a label like "START_LOOP:"
                token.pop_back(); // Remove ':'
                labels[token] = current_address;
            } else {
                current_address++; // Opcode
                // Check if it needs an operand (number)
                OpCode op = get_opcode_from_string(token);
                if (op == OpCode::PUSH || op == OpCode::STORE || op == OpCode::LOAD || 
                    op == OpCode::JMP || op == OpCode::JEQ || op == OpCode::JNE) {
                    current_address++; 
                }
            }
        }

        // ==========================================
        // PASS 2: Generate the Proprietary Binary
        // ==========================================
        file.clear();
        file.seekg(0); // Reset file pointer to beginning

        while (std::getline(file, line)) {
            std::istringstream iss(line);
            iss >> token;
            if (token.empty() || token[0] == ';' || token.back() == ':') continue;

            OpCode op = get_opcode_from_string(token);
            if (op == OpCode::COUNT) {
                std::cerr << "[!] Syntax Error: Unknown command '" << token << "'\n";
                exit(1);
            }

            // 1. Write the Mutated Hex Code
            program.bytecode.push_back(program.key.map[static_cast<int>(op)]);

            // 2. Handle Arguments (Numbers or Jumps)
            if (op == OpCode::PUSH || op == OpCode::STORE || op == OpCode::LOAD) {
                int val;
                iss >> val;
                program.bytecode.push_back(static_cast<uint8_t>(val));
            } 
            else if (op == OpCode::JMP || op == OpCode::JEQ || op == OpCode::JNE) {
                std::string label_target;
                iss >> label_target;
                if (labels.find(label_target) == labels.end()) {
                    std::cerr << "[!] Compile Error: Undefined label '" << label_target << "'\n";
                    exit(1);
                }
                program.bytecode.push_back(static_cast<uint8_t>(labels[label_target]));
            }
        }

        std::cout << "[+] Compilation Successful. Proprietary Binary Generated.\n";
        return program;
    }
};