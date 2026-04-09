#include <iostream>
#include <fstream>

// Including the source files directly for easy one-command compilation
#include "compiler/parser.cpp"
#include "compiler/analyzer.cpp"
#include "vm/cpu.cpp"

// Helper function to create a sample file automatically
void create_sample_file() {
    std::ofstream file("test.ae");
    file << "; --- Project Aether Sample Program ---\n";
    file << "; This program calculates 15 + 25 and prints it\n\n";
    file << "PUSH 15\n";
    file << "PUSH 25\n";
    file << "ADD\n";
    file << "STORE 1    ; Store result in memory slot 1\n";
    file << "LOAD 1     ; Load it back from memory\n";
    file << "PRINT      ; Output the result\n";
    file << "HALT\n";
    file.close();
}

int main() {
    std::cout << "==========================================\n";
    std::cout << "      PROJECT AETHER: MASTER CONTROL      \n";
    std::cout << "==========================================\n\n";

    // 1. Write the source code
    std::cout << "[*] Step 1: Writing Source File (test.ae)...\n";
    create_sample_file();

    // 2. Compile and Encrypt
    std::cout << "[*] Step 2: Compiling into Polymorphic Binary...\n";
    AetherBinary executable = AetherCompiler::compile_file("test.ae");

    // 3. Analyze (The Visual Proof)
    std::cout << "\n[*] Step 3: Hex Dump Analysis...\n";
    AetherAnalyzer::print_hexdump(executable);

    // 4. Execute
    std::cout << "\n[*] Step 4: Booting Virtual Machine...\n";
    AetherVM vm;
    vm.execute(executable);

    return 0;
}